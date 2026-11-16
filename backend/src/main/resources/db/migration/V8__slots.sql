-- Collection slots. Availability for a day = template capacity − slot_usage.booked_count, unless the day is blacked out.
-- Times are local to app.slots.zone (Asia/Kolkata).

CREATE TABLE slot_template (
    id         varchar(40) PRIMARY KEY,                 -- e.g. 'home-0700'; part of the public slot id
    mode       varchar(4)  NOT NULL CHECK (mode IN ('home', 'lab')),
    city_slug  varchar(60) REFERENCES city (slug),     -- NULL = every city
    weekdays   smallint    NOT NULL DEFAULT 127         -- bit 0 = Monday … bit 6 = Sunday
        CHECK (weekdays BETWEEN 1 AND 127),
    start_time time        NOT NULL,
    end_time   time        NOT NULL,
    capacity   integer     NOT NULL CHECK (capacity >= 0),
    active     boolean     NOT NULL DEFAULT true,
    CHECK (end_time > start_time)
);

CREATE INDEX ix_slot_template_mode ON slot_template (mode, active);

-- Days with no collections (holidays, lab maintenance). NULL mode/city = applies to all.
CREATE TABLE slot_blackout (
    id         uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    date       date         NOT NULL,
    mode       varchar(4)   CHECK (mode IN ('home', 'lab')),
    city_slug  varchar(60)  REFERENCES city (slug),
    reason     varchar(200) NOT NULL
);

CREATE INDEX ix_slot_blackout_date ON slot_blackout (date);

-- Bookings per slot per day. slot_key = slot_template.id, or 'express' for the same-day express window.
-- Written by bookings (Phase 5) with optimistic locking on version.
CREATE TABLE slot_usage (
    slot_date    date        NOT NULL,
    slot_key     varchar(40) NOT NULL,
    booked_count integer     NOT NULL DEFAULT 0 CHECK (booked_count >= 0),
    version      integer     NOT NULL DEFAULT 0,
    PRIMARY KEY (slot_date, slot_key)
);

-- Seed: the hours the frontend mock offers. Home visits are 1 hour, lab check-ins 30 minutes.
INSERT INTO slot_template (id, mode, start_time, end_time, capacity)
SELECT 'home-' || lpad(h::text, 2, '0') || '00', 'home', make_time(h, 0, 0), make_time(h + 1, 0, 0), 5
FROM unnest(ARRAY[6, 7, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20]) AS h;

INSERT INTO slot_template (id, mode, start_time, end_time, capacity)
SELECT 'lab-' || lpad(h::text, 2, '0') || '00', 'lab', make_time(h, 0, 0), make_time(h, 30, 0), 6
FROM unnest(ARRAY[7, 8, 9, 10, 11, 12, 13, 15, 16, 17, 18, 19]) AS h;
