ALTER TABLE events
    ADD COLUMN activity_type varchar(32),
    ADD COLUMN route_type varchar(8),
    ADD COLUMN location_name varchar(240),
    ADD COLUMN address varchar(500),
    ADD COLUMN lat double precision,
    ADD COLUMN lng double precision,
    ADD COLUMN start_name varchar(240),
    ADD COLUMN start_address varchar(500),
    ADD COLUMN start_lat double precision,
    ADD COLUMN start_lng double precision,
    ADD COLUMN end_name varchar(240),
    ADD COLUMN end_address varchar(500),
    ADD COLUMN end_lat double precision,
    ADD COLUMN end_lng double precision,
    ADD COLUMN distance_km double precision,
    ADD COLUMN duration_minutes integer,
    ADD COLUMN level varchar(24);

ALTER TABLE events ADD CONSTRAINT chk_events_route_type
    CHECK (route_type IS NULL OR route_type IN ('POINT', 'ROUTE'));
ALTER TABLE events ADD CONSTRAINT chk_events_lat_range
    CHECK (lat IS NULL OR lat BETWEEN -90 AND 90);
ALTER TABLE events ADD CONSTRAINT chk_events_lng_range
    CHECK (lng IS NULL OR lng BETWEEN -180 AND 180);
ALTER TABLE events ADD CONSTRAINT chk_events_start_lat_range
    CHECK (start_lat IS NULL OR start_lat BETWEEN -90 AND 90);
ALTER TABLE events ADD CONSTRAINT chk_events_start_lng_range
    CHECK (start_lng IS NULL OR start_lng BETWEEN -180 AND 180);
ALTER TABLE events ADD CONSTRAINT chk_events_end_lat_range
    CHECK (end_lat IS NULL OR end_lat BETWEEN -90 AND 90);
ALTER TABLE events ADD CONSTRAINT chk_events_end_lng_range
    CHECK (end_lng IS NULL OR end_lng BETWEEN -180 AND 180);
ALTER TABLE events ADD CONSTRAINT chk_events_route_coordinates
    CHECK (route_type IS DISTINCT FROM 'ROUTE' OR
           (start_lat IS NOT NULL AND start_lng IS NOT NULL AND end_lat IS NOT NULL AND end_lng IS NOT NULL));
ALTER TABLE events ADD CONSTRAINT chk_events_point_coordinates
    CHECK (route_type IS DISTINCT FROM 'POINT' OR (lat IS NOT NULL AND lng IS NOT NULL));

INSERT INTO demo_users(id, display_name, email, password_hash) VALUES
('kochi_guest_1','Maya Nair','maya@fitmate.local','$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGtraGz2Z8A8Jr1J8K'),
('kochi_guest_2','Arjun Pillai','arjun@fitmate.local','$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGtraGz2Z8A8Jr1J8K'),
('kochi_guest_3','Nila Thomas','nila@fitmate.local','$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGtraGz2Z8A8Jr1J8K')
ON CONFLICT (id) DO NOTHING;

-- Add once through Flyway so both fresh and already-running databases receive the demo activities.
INSERT INTO events (id, organizer_id, title, activity, description, venue, starts_at, capacity, join_mode,
                    activity_type, route_type, location_name, address, lat, lng, start_name, start_address,
                    start_lat, start_lng, end_name, end_address, end_lat, end_lng, distance_km, duration_minutes, level)
VALUES
('2b2a0000-0000-4000-8000-000000000001','alex','Sunrise Marine Drive Run','Running','Easy waterfront miles; all paces welcome.','Marine Drive, Kochi',now()+interval '1 day',12,'INSTANT','RUN','ROUTE',NULL,NULL,NULL,NULL,'High Court Junction','Marine Drive, Kochi, Kerala',9.9816,76.2755,'Marine Drive walkway','Marine Drive, Kochi, Kerala',9.9728,76.2792,2.4,25,'BEGINNER'),
('2b2a0000-0000-4000-8000-000000000002','alex','Sunday Fort Kochi Cycle Rally','Cycling','Social cycle with a relaxed finish by the beach.','Fort Kochi, Kochi',now()+interval '2 days',15,'APPROVAL','CYCLE','ROUTE',NULL,NULL,NULL,NULL,'Ernakulam Boat Jetty','Main Boat Jetty, Ernakulam, Kochi',9.9748,76.2785,'Fort Kochi Beach','Fort Kochi, Kochi, Kerala',9.9655,76.2425,7.2,35,'INTERMEDIATE'),
('2b2a0000-0000-4000-8000-000000000003','sam','Beginner Subash Park Walk','Walking','A friendly morning walk with introductions and tea after.','Subash Park, Kochi',now()+interval '1 day 3 hours',10,'INSTANT','WALK','ROUTE',NULL,NULL,NULL,NULL,'Subash Park Gate','Park Avenue, Ernakulam, Kochi',9.9712,76.2792,'Marine Drive Viewpoint','Marine Drive, Kochi, Kerala',9.9794,76.2768,1.6,25,'BEGINNER'),
('2b2a0000-0000-4000-8000-000000000004','alex','Panampilly Nagar Turf Football','Football/Turf','Five-a-side friendly match; bring turf shoes.','Panampilly Nagar, Kochi',now()+interval '2 days 4 hours',10,'APPROVAL','FOOTBALL/TURF','POINT','Panampilly Sports Arena','Panampilly Nagar, Kochi, Kerala',9.9585,76.3031,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'INTERMEDIATE'),
('2b2a0000-0000-4000-8000-000000000005','sam','Saturday Badminton Doubles','Badminton','Mixed doubles, beginners welcome.','Kadavanthra Indoor Courts, Kochi',now()+interval '3 days',8,'APPROVAL','BADMINTON','POINT','Kadavanthra Indoor Courts','Kadavanthra, Kochi, Kerala',9.9668,76.2997,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'BEGINNER'),
('2b2a0000-0000-4000-8000-000000000006','alex','Kakkanad Evening Run','Running','Steady paced loop after work.','Infopark, Kakkanad',now()+interval '2 days 8 hours',8,'INSTANT','RUN','ROUTE',NULL,NULL,NULL,NULL,'Infopark Main Gate','Infopark, Kakkanad, Kochi',10.0094,76.3627,'Kakkanad Bus Park','Kakkanad, Kochi, Kerala',10.0151,76.3423,3.1,30,'INTERMEDIATE'),
('2b2a0000-0000-4000-8000-000000000007','sam','Fort Kochi Sunset Walk','Walking','Slow sunset stroll and local photo stops.','Fort Kochi Beach, Kochi',now()+interval '3 days 12 hours',12,'INSTANT','WALK','ROUTE',NULL,NULL,NULL,NULL,'Chinese Fishing Nets','Fort Kochi, Kochi',9.9665,76.2428,'Santa Cruz Basilica','Fort Kochi, Kochi',9.9674,76.2438,1.2,30,'BEGINNER'),
('2b2a0000-0000-4000-8000-000000000008','alex','Community Yoga by the Water','Yoga','Bring a mat; guided beginner-friendly session.','Marine Drive, Kochi',now()+interval '4 days',20,'INSTANT','YOGA','POINT','Rainbow Bridge Promenade','Marine Drive, Kochi, Kerala',9.9778,76.2771,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'BEGINNER'),
('2b2a0000-0000-4000-8000-000000000009','sam','Kaloor Weekend Badminton','Badminton','One spot left for doubles.','Regional Sports Centre, Kaloor',now()+interval '5 days',3,'APPROVAL','BADMINTON','POINT','Regional Sports Centre','Kaloor, Kochi, Kerala',9.9974,76.2912,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'INTERMEDIATE'),
('2b2a0000-0000-4000-8000-000000000010','alex','Full Sunrise Walk Crew','Walking','This sample meetup is intentionally full.','Marine Drive, Kochi',now()+interval '6 days',2,'INSTANT','WALK','ROUTE',NULL,NULL,NULL,NULL,'High Court Junction','Marine Drive, Kochi, Kerala',9.9816,76.2755,'Subash Park','Park Avenue, Kochi, Kerala',9.9712,76.2792,1.5,24,'BEGINNER');

-- Seed realistic confirmed attendance for nearly-full and full examples.
INSERT INTO event_participants(event_id,user_id,status)
VALUES ('2b2a0000-0000-4000-8000-000000000009','kochi_guest_1','CONFIRMED'),
       ('2b2a0000-0000-4000-8000-000000000009','kochi_guest_2','CONFIRMED'),
       ('2b2a0000-0000-4000-8000-000000000010','kochi_guest_1','CONFIRMED'),
       ('2b2a0000-0000-4000-8000-000000000010','kochi_guest_3','CONFIRMED')
ON CONFLICT (event_id,user_id) DO NOTHING;
