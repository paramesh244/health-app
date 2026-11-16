-- Bookings. Patients, tests, address and centre are stored as snapshots taken at booking time,
-- so later edits to a family member, address or price never change a past booking.

CREATE TABLE emedic (
    id          uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    name        varchar(100) NOT NULL,
    phone       varchar(20)  NOT NULL,
    rating      numeric(2,1) NOT NULL DEFAULT 5.0,
    collections integer      NOT NULL DEFAULT 0,
    city_slug   varchar(60)  REFERENCES city (slug),    -- NULL = works in every city
    active      boolean      NOT NULL DEFAULT true
);

INSERT INTO emedic (name, phone, rating, collections) VALUES
    ('Priya Nair',   '+91 98450 22113', 4.9, 2140),
    ('Imran Shaikh', '+91 99023 18764', 4.8, 1876),
    ('Lakshmi Rao',  '+91 97411 50298', 4.9, 2655),
    ('Rahul Verma',  '+91 98861 44120', 4.8, 3412);

CREATE TABLE booking (
    id             uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    code           varchar(8)    NOT NULL UNIQUE,         -- public id shown to customers, e.g. BK7Q2M4X
    user_id        uuid          NOT NULL REFERENCES app_user (id),
    status         varchar(12)   NOT NULL
        CHECK (status IN ('booked', 'assigned', 'en-route', 'collected', 'processing', 'report-ready', 'cancelled')),
    mode           varchar(4)    NOT NULL CHECK (mode IN ('home', 'lab')),
    city_slug      varchar(60)   NOT NULL REFERENCES city (slug),
    slot_date      date          NOT NULL,
    slot_key       varchar(40)   NOT NULL,                -- slot_template.id or 'express'
    slot_start     time          NOT NULL,
    slot_end       time          NOT NULL,
    address        jsonb,                                 -- snapshot (home collection)
    centre         jsonb,                                 -- snapshot (lab visit)
    mrp            numeric(10,2) NOT NULL,
    price          numeric(10,2) NOT NULL,
    discount       numeric(10,2) NOT NULL,
    coupon         numeric(10,2) NOT NULL,
    coupon_code    varchar(30),
    collection_fee numeric(10,2) NOT NULL,
    total          numeric(10,2) NOT NULL,
    payment_method varchar(4)    NOT NULL CHECK (payment_method IN ('upi', 'card', 'cash')),
    paid           boolean       NOT NULL,
    cancel_reason  varchar(200),
    emedic_id      uuid          REFERENCES emedic (id),
    created_at     timestamptz   NOT NULL,
    updated_at     timestamptz   NOT NULL,
    CHECK ((mode = 'home' AND address IS NOT NULL) OR (mode = 'lab' AND centre IS NOT NULL))
);

CREATE INDEX ix_booking_user ON booking (user_id, created_at DESC);
CREATE INDEX ix_booking_status ON booking (status, created_at);
CREATE INDEX ix_booking_slot ON booking (slot_date, slot_key);

-- The people tested in a booking (snapshot; patient_id may outlive the family member).
CREATE TABLE booking_patient (
    id         uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id uuid         NOT NULL REFERENCES booking (id) ON DELETE CASCADE,
    patient_id uuid         NOT NULL,
    name       varchar(100) NOT NULL,
    age        integer      NOT NULL,
    gender     varchar(10)  NOT NULL,
    relation   varchar(10)  NOT NULL,
    position   integer      NOT NULL,
    UNIQUE (booking_id, patient_id)
);

-- Each test/package booked, with its price at booking time and who it is for.
CREATE TABLE booking_line (
    id            uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id    uuid          NOT NULL REFERENCES booking (id) ON DELETE CASCADE,
    item_id       varchar(120)  NOT NULL REFERENCES catalog_item (id),
    name          varchar(200)  NOT NULL,
    kind          varchar(10)   NOT NULL,
    price         numeric(10,2) NOT NULL,
    mrp           numeric(10,2) NOT NULL,
    fasting_hours integer       NOT NULL,
    patient_ids   uuid[]        NOT NULL,
    position      integer       NOT NULL
);

CREATE INDEX ix_booking_line_booking ON booking_line (booking_id);
CREATE INDEX ix_booking_line_item ON booking_line (item_id);

-- Timeline shown to the customer (status changes, reschedules).
CREATE TABLE booking_event (
    id         uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id uuid         NOT NULL REFERENCES booking (id) ON DELETE CASCADE,
    status     varchar(12)  NOT NULL,
    note       varchar(300),
    actor      varchar(10)  NOT NULL CHECK (actor IN ('customer', 'system', 'ops')),
    at         timestamptz  NOT NULL
);

CREATE INDEX ix_booking_event_booking ON booking_event (booking_id, at);
