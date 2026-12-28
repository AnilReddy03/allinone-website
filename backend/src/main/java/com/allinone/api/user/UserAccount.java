package com.allinone.api.user;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PostLoad;
import jakarta.persistence.PostPersist;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.Instant;
import org.springframework.data.domain.Persistable;

@Entity
@Table(name = "aio_user")
public class UserAccount implements Persistable<String> {
    @Id
    @Column(length = 16)
    private String phone;

    @Column(length = 254)
    private String email;

    @Column(name = "full_name", nullable = false, length = 80)
    private String fullName;

    @Column(nullable = false, length = 120)
    private String area;

    @Column(nullable = false, length = 24)
    private String language;

    @Column(name = "work_types", nullable = false, length = 1000)
    private String workTypes;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "password_hash", length = 100)
    private String passwordHash;

    @Column(name = "is_demo", nullable = false)
    private boolean demo;

    @Column(name = "failed_logins", nullable = false)
    private int failedLogins;

    @Column(name = "locked_until")
    private Instant lockedUntil;

    /** A new account must be inserted, never merged over an existing one. */
    @Transient
    private boolean fresh;

    protected UserAccount() {}

    public UserAccount(String phone, String fullName, String area, String language, String workTypes,
                       String passwordHash, boolean demo, Instant createdAt) {
        this(phone, null, fullName, area, language, workTypes, passwordHash, demo, createdAt);
    }

    public UserAccount(String phone, String email, String fullName, String area, String language, String workTypes,
                       String passwordHash, boolean demo, Instant createdAt) {
        this.phone = phone;
        this.email = email;
        this.fullName = fullName;
        this.area = area;
        this.language = language;
        this.workTypes = workTypes;
        this.passwordHash = passwordHash;
        this.demo = demo;
        this.createdAt = createdAt;
        this.fresh = true;
    }

    @Override
    public String getId() { return phone; }

    @Override
    public boolean isNew() { return fresh; }

    @PostLoad
    @PostPersist
    void markStored() { fresh = false; }

    public String getPhone() { return phone; }
    public String getEmail() { return email; }
    public String getFullName() { return fullName; }
    public String getArea() { return area; }
    public String getLanguage() { return language; }
    public String getWorkTypes() { return workTypes; }
    public String getPasswordHash() { return passwordHash; }
    public boolean isDemo() { return demo; }

    public boolean isLocked(Instant now) { return lockedUntil != null && lockedUntil.isAfter(now); }

    public void recordFailedLogin(int maxAttempts, Instant lockUntil) {
        if (++failedLogins >= maxAttempts) {
            lockedUntil = lockUntil;
            failedLogins = 0;
        }
    }

    public void recordSuccessfulLogin() {
        failedLogins = 0;
        lockedUntil = null;
    }
}
