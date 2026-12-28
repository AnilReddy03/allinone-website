package com.allinone.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(Auth auth, Demo demo, Cors cors) {
    public record Auth(long sessionHours, int loginMaxAttempts, long lockMinutes, int ipLimit, String countryCode) {}
    public record Demo(boolean enabled, String phone) {}
    public record Cors(String allowedOrigins) {}
}
