-- MVP demo accounts now use direct string comparison; update known demo credentials.
UPDATE demo_users
SET password_hash = 'FitmateDemo2026!'
WHERE id IN ('alex', 'sam', 'kochi_guest_1', 'kochi_guest_2', 'kochi_guest_3');
