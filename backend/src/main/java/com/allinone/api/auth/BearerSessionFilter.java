package com.allinone.api.auth;

import com.allinone.api.config.Crypto;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class BearerSessionFilter extends OncePerRequestFilter {
    private final ApiSessionRepository sessions;
    private final Crypto crypto;

    public BearerSessionFilter(ApiSessionRepository sessions, Crypto crypto) {
        this.sessions = sessions;
        this.crypto = crypto;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String rawToken = header.substring(7).trim();
            if (!rawToken.isBlank()) {
                sessions.findByTokenHashAndRevokedFalse(crypto.sha256(rawToken))
                        .filter(session -> session.getExpiresAt().isAfter(Instant.now()))
                        .ifPresent(session -> SecurityContextHolder.getContext().setAuthentication(
                                new UsernamePasswordAuthenticationToken(session.getPhone(), null, AuthorityUtils.NO_AUTHORITIES)));
            }
        }
        chain.doFilter(request, response);
    }
}
