CREATE TABLE demo_users (id varchar(80) PRIMARY KEY, display_name varchar(120) NOT NULL);
INSERT INTO demo_users(id,display_name) VALUES ('alex','Alex Organizer'),('sam','Sam Participant');
CREATE TABLE events (
 id uuid PRIMARY KEY, organizer_id varchar(80) NOT NULL REFERENCES demo_users(id),
 title varchar(200) NOT NULL, activity varchar(80) NOT NULL, description text,
 venue varchar(240) NOT NULL, starts_at timestamptz NOT NULL, capacity integer NOT NULL CHECK(capacity > 0),
 join_mode varchar(16) NOT NULL CHECK(join_mode IN ('INSTANT','APPROVAL')),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE event_participants (
 event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE, user_id varchar(80) NOT NULL REFERENCES demo_users(id),
 status varchar(16) NOT NULL CHECK(status IN ('PENDING','CONFIRMED','REJECTED','LEFT')),
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(event_id,user_id)
);
CREATE INDEX idx_event_participants_status ON event_participants(event_id,status);
CREATE INDEX idx_events_starts ON events(starts_at);

-- Stable development-only demo events make first-run discovery useful.
INSERT INTO events(id,organizer_id,title,activity,description,venue,starts_at,capacity,join_mode) VALUES
 ('1a2a0000-0000-4000-8000-000000000001','alex','Easy morning miles','Running','A relaxed, beginner-friendly loop. All paces welcome.','Lalbagh West Gate',now()+interval '1 day',6,'INSTANT'),
 ('1a2a0000-0000-4000-8000-000000000002','alex','Rally & refreshments','Badminton','Friendly doubles and a chance to meet the neighborhood.','Indiranagar community courts',now()+interval '2 days',4,'APPROVAL');
