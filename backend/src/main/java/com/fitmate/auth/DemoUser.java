package com.fitmate.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "demo_users")
public class DemoUser {
    @Id
    private String id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(name = "display_name", nullable = false)
    private String displayName;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(length = 40)
    private String gender;

    @Column(name = "about_me", length = 280)
    private String about;

    @Column(name = "experience_level", length = 20)
    private String experienceLevel;

    protected DemoUser() {}

    public DemoUser(String id, String email, String displayName, String passwordHash) {
        this.id = id;
        this.email = email;
        this.displayName = displayName;
        this.passwordHash = passwordHash;
    }

    public String getId() { return id; }
    public String getEmail() { return email; }
    public String getDisplayName() { return displayName; }
    public String getPasswordHash() { return passwordHash; }
    public String getGender() { return gender; }
    public String getAbout() { return about; }
    public String getExperienceLevel() { return experienceLevel; }

    public void updateProfile(String gender, String about, String experienceLevel) {
        this.gender = gender;
        this.about = about;
        this.experienceLevel = experienceLevel;
    }

    public boolean isProfileComplete() {
        return gender != null && !gender.isBlank() && about != null && !about.isBlank();
    }
}
