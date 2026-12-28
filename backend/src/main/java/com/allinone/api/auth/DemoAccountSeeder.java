package com.allinone.api.auth;

import com.allinone.api.config.AppProperties;
import com.allinone.api.user.UserAccount;
import com.allinone.api.user.UserAccountRepository;
import java.time.Instant;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Creates the single demo account when DEMO_LOGIN_ENABLED=true, and signs it out when disabled. */
@Component
public class DemoAccountSeeder implements ApplicationRunner {
    private static final String DEMO_PASSWORD = "123456";

    private final AppProperties properties;
    private final UserAccountRepository users;
    private final ApiSessionRepository sessions;
    private final PasswordEncoder passwordEncoder;

    public DemoAccountSeeder(AppProperties properties, UserAccountRepository users,
                             ApiSessionRepository sessions, PasswordEncoder passwordEncoder) {
        this.properties = properties;
        this.users = users;
        this.sessions = sessions;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        String phone = properties.demo().phone();
        if (!properties.demo().enabled()) {
            users.findById(phone).filter(UserAccount::isDemo).ifPresent(user -> sessions.revokeAllFor(phone));
            return;
        }
        // An existing account is never overwritten.
        if (!users.existsById(phone)) {
            users.save(new UserAccount(phone, "Demo User", "Madhapur", "English", "",
                    passwordEncoder.encode(DEMO_PASSWORD), true, Instant.now()));
        }
    }
}
