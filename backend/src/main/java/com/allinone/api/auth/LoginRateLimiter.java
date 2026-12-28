package com.allinone.api.auth;

import com.allinone.api.config.AppProperties;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Per-IP limit held in memory: enough for one API instance. Use a shared store before running several. */
@Component
public class LoginRateLimiter {
    private static final long WINDOW_SECONDS = 300;
    private final Map<String, Integer> attempts = new ConcurrentHashMap<>();
    private final int limit;
    private long window;

    public LoginRateLimiter(AppProperties properties) {
        this.limit = properties.auth().ipLimit();
    }

    public void check(String ip) {
        long current = Instant.now().getEpochSecond() / WINDOW_SECONDS;
        synchronized (this) {
            if (current != window) {
                window = current;
                attempts.clear();
            }
            if (attempts.merge(ip, 1, Integer::sum) > limit)
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many attempts. Try again in a few minutes.");
        }
    }
}
