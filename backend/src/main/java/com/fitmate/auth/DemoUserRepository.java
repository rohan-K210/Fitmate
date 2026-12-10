package com.fitmate.auth;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface DemoUserRepository extends JpaRepository<DemoUser, String> {
    Optional<DemoUser> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
}
