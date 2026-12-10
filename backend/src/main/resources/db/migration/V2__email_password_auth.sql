ALTER TABLE demo_users ADD COLUMN email varchar(254);
ALTER TABLE demo_users ADD COLUMN password_hash varchar(100);

-- Development-only credentials. Shared BCrypt hash for the documented demo password.
UPDATE demo_users
SET email = 'alex@fitmate.local',
    password_hash = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGtraGz2Z8A8Jr1J8K'
WHERE id = 'alex';
UPDATE demo_users
SET email = 'sam@fitmate.local',
    password_hash = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGtraGz2Z8A8Jr1J8K'
WHERE id = 'sam';

ALTER TABLE demo_users ALTER COLUMN email SET NOT NULL;
ALTER TABLE demo_users ALTER COLUMN password_hash SET NOT NULL;
CREATE UNIQUE INDEX idx_demo_users_email_lower ON demo_users (lower(email));
