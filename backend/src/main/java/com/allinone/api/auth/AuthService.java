package com.allinone.api.auth;

import com.allinone.api.config.AppProperties;
import com.allinone.api.config.Crypto;
import com.allinone.api.user.UserAccount;
import com.allinone.api.user.UserAccountRepository;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {
    private static final String LOGIN_FAILED =
            "Mobile number or password is incorrect. After several failed attempts, wait 15 minutes.";

    private final ApiSessionRepository sessions;
    private final UserAccountRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties properties;
    private final Crypto crypto;
    private final SecureRandom random = new SecureRandom();
    /** Compared against when there is no usable account, so response time does not reveal which numbers exist. */
    private final String dummyHash;

    public AuthService(ApiSessionRepository sessions, UserAccountRepository users,
                       PasswordEncoder passwordEncoder, AppProperties properties, Crypto crypto) {
        this.sessions = sessions;
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
        this.crypto = crypto;
        this.dummyHash = passwordEncoder.encode(randomToken());
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public AuthResponse login(String submittedPhone, String password) {
        String phone = normalizePhone(submittedPhone);
        UserAccount account = users.findForLogin(phone).orElse(null);
        Instant now = Instant.now();
        boolean usable = account != null && account.getPasswordHash() != null && !account.isLocked(now)
                && (!account.isDemo() || properties.demo().enabled());
        boolean matches = fitsBcrypt(password)
                && passwordEncoder.matches(password, usable ? account.getPasswordHash() : dummyHash);
        if (!usable || !matches) {
            // The demo password is public, so locking it would only let strangers block the demo.
            if (usable && !account.isDemo()) {
                account.recordFailedLogin(properties.auth().loginMaxAttempts(),
                        now.plus(properties.auth().lockMinutes(), ChronoUnit.MINUTES));
            }
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, LOGIN_FAILED);
        }
        account.recordSuccessfulLogin();
        return issueSession(account);
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String phone = normalizePhone(request.phone());
        String email = request.email().trim().toLowerCase(java.util.Locale.ROOT);
        String password = request.password();
        if (password == null || password.length() < 8 || !fitsBcrypt(password) || password.contains(phone))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Use a password of 8 to 64 characters that does not contain your mobile number");
        boolean reservedForDemo = properties.demo().enabled() && phone.equals(properties.demo().phone());
        if (reservedForDemo || users.existsById(phone))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account already exists for this mobile number");
        if (users.existsByEmail(email))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account already exists for this email address");
        List<String> workTypes = request.workTypes() == null ? List.of() : request.workTypes();
        UserAccount account = users.saveAndFlush(new UserAccount(phone, email, request.name().trim(),
                request.area().trim(), request.language(), String.join(",", workTypes),
                passwordEncoder.encode(password), false, Instant.now()));
        return issueSession(account);
    }

    @Transactional(readOnly = true)
    public AuthResponse current(String phone) {
        UserAccount account = users.findById(phone)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Account not found"));
        return response(account, null);
    }

    @Transactional
    public void logout(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) return;
        sessions.findById(crypto.sha256(rawToken)).ifPresent(session -> {
            session.revoke();
            sessions.save(session);
        });
    }

    public String normalizePhone(String raw) {
        if (raw == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mobile number is required");
        String digits = raw.replaceAll("\\D", "");
        String countryCode = properties.auth().countryCode().replaceAll("\\D", "");
        if (digits.matches("[6-9]\\d{9}")) return digits;
        if (digits.length() == countryCode.length() + 10 && digits.startsWith(countryCode)
                && digits.substring(countryCode.length()).matches("[6-9]\\d{9}"))
            return digits.substring(countryCode.length());
        throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid Indian 10-digit mobile number");
    }

    /** BCrypt only reads the first 72 bytes. */
    private static boolean fitsBcrypt(String password) {
        return password != null && password.length() <= 64
                && password.getBytes(StandardCharsets.UTF_8).length <= 72;
    }

    private AuthResponse issueSession(UserAccount account) {
        String token = randomToken();
        Instant now = Instant.now();
        sessions.save(new ApiSession(crypto.sha256(token), account.getPhone(), now,
                now.plus(properties.auth().sessionHours(), ChronoUnit.HOURS)));
        return response(account, token);
    }

    private AuthResponse response(UserAccount account, String token) {
        List<String> types = account.getWorkTypes().isBlank() ? List.of() : List.of(account.getWorkTypes().split(","));
        return new AuthResponse(token, new UserView(account.getPhone(), account.getEmail(), account.getFullName(),
                account.getArea(), account.getLanguage(), types));
    }

    private String randomToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes);
    }

    public record AuthResponse(String accessToken, UserView user) {}
    public record UserView(String phone, String email, String name, String area, String lang, List<String> types) {}
    public record RegisterRequest(String phone, String email, String name, String area, String language,
                                  List<String> workTypes, String password) {}
}
