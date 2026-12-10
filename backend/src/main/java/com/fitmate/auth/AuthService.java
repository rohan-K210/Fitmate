package com.fitmate.auth;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {
    private final DemoUserRepository users;
    public AuthService(DemoUserRepository users) {
        this.users = users;
    }

    @Transactional
    public DemoUser register(AuthController.RegisterRequest request) {
        String email = request.email().trim().toLowerCase(java.util.Locale.ROOT);
        try {
            String id = "u_" + UUID.randomUUID();
            return users.saveAndFlush(new DemoUser(id, email, request.displayName().trim(), request.password()));
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
    }

    @Transactional(readOnly = true)
    public Map<String, Object> publicUser(String email) {
        DemoUser user = users.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        return Map.of("id", user.getId(), "email", user.getEmail(), "displayName", user.getDisplayName(),
                "profileComplete", user.isProfileComplete());
    }

    @Transactional(readOnly = true)
    public Map<String, Object> profile(String email) {
        DemoUser user = findUser(email);
        return profileView(user);
    }

    @Transactional
    public Map<String, Object> updateProfile(String email, ProfileController.UpdateProfileRequest request) {
        DemoUser user = findUser(email);
        String experience = request.experienceLevel() == null || request.experienceLevel().isBlank()
                ? null : request.experienceLevel().trim().toUpperCase(java.util.Locale.ROOT);
        if (experience != null && !java.util.Set.of("BEGINNER", "INTERMEDIATE", "ADVANCED").contains(experience)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "experienceLevel must be BEGINNER, INTERMEDIATE, or ADVANCED");
        }
        user.updateProfile(request.gender().trim(), request.about().trim(), experience);
        return profileView(user);
    }

    private DemoUser findUser(String email) {
        return users.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private Map<String, Object> profileView(DemoUser user) {
        Map<String, Object> profile = new java.util.LinkedHashMap<>();
        profile.put("gender", user.getGender());
        profile.put("about", user.getAbout());
        profile.put("experienceLevel", user.getExperienceLevel());
        profile.put("profileComplete", user.isProfileComplete());
        return profile;
    }
}
