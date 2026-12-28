package com.allinone.api.auth;

import com.allinone.api.config.AppProperties;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService auth;
    private final AppProperties properties;
    private final LoginRateLimiter limiter;

    public AuthController(AuthService auth, AppProperties properties, LoginRateLimiter limiter) {
        this.auth = auth;
        this.properties = properties;
        this.limiter = limiter;
    }

    @GetMapping("/config")
    public ClientAuthConfig config() {
        boolean demo = properties.demo().enabled();
        return new ClientAuthConfig(demo, demo ? properties.demo().phone() : null);
    }

    @PostMapping("/login")
    public AuthService.AuthResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        limiter.check(http.getRemoteAddr());
        return auth.login(request.phone(), request.password());
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public AuthService.AuthResponse register(@Valid @RequestBody RegistrationRequest request, HttpServletRequest http) {
        limiter.check(http.getRemoteAddr());
        return auth.register(new AuthService.RegisterRequest(request.phone(), request.email(), request.name(),
                request.area(), request.language(), request.workTypes(), request.password()));
    }

    @GetMapping("/me")
    public AuthService.AuthResponse current(Principal principal) {
        if (principal == null) throw new org.springframework.web.server.ResponseStatusException(HttpStatus.UNAUTHORIZED, "Log in required");
        return auth.current(principal.getName());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        auth.logout(authorization != null && authorization.startsWith("Bearer ") ? authorization.substring(7) : null);
    }

    public record LoginRequest(@NotBlank @Size(max = 24) String phone, @NotBlank @Size(max = 64) String password) {}
    public record ClientAuthConfig(boolean demoLoginEnabled, String demoPhone) {}
    public record RegistrationRequest(@NotBlank @Size(max = 24) String phone,
                                      @NotBlank @Email @Size(max = 254) String email,
                                      @NotBlank @Size(max = 80) String name,
                                      @NotBlank @Size(max = 120) String area,
                                      @NotBlank @Size(max = 24) String language,
                                      List<@Size(max = 80) String> workTypes,
                                      @NotBlank @Size(min = 8, max = 64) String password) {}
}
