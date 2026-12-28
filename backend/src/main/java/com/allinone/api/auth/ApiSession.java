package com.allinone.api.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "aio_api_session")
public class ApiSession {
    @Id
    @Column(name = "token_hash", length = 64)
    private String tokenHash;
    @Column(nullable = false, length = 16)
    private String phone;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;
    @Column(nullable = false)
    private boolean revoked;

    protected ApiSession() {}

    public ApiSession(String tokenHash, String phone, Instant createdAt, Instant expiresAt) {
        this.tokenHash = tokenHash;
        this.phone = phone;
        this.createdAt = createdAt;
        this.expiresAt = expiresAt;
    }

    public String getPhone() { return phone; }
    public Instant getExpiresAt() { return expiresAt; }
    public boolean isRevoked() { return revoked; }
    public void revoke() { revoked = true; }
}
