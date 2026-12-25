package com.quickeats.repository;

import com.quickeats.model.RefreshToken;
import com.quickeats.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Repository
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    Optional<RefreshToken> findByToken(String token);

    @Modifying
    @Transactional
    @org.springframework.data.jpa.repository.Query("delete from RefreshToken t where t.user = ?1")
    int deleteByUser(User user);

    @Modifying
    @Transactional
    @org.springframework.data.jpa.repository.Query("delete from RefreshToken t where t.token = ?1")
    int deleteByToken(String token);
}
