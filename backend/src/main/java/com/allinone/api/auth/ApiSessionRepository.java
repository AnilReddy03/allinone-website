package com.allinone.api.auth;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ApiSessionRepository extends JpaRepository<ApiSession, String> {
    Optional<ApiSession> findByTokenHashAndRevokedFalse(String tokenHash);

    @org.springframework.transaction.annotation.Transactional
    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.data.jpa.repository.Query("update ApiSession s set s.revoked = true where s.phone = :phone")
    void revokeAllFor(@org.springframework.data.repository.query.Param("phone") String phone);
}
