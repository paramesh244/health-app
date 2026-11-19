-- Staff accounts (username + password) for the admin dashboard and eMedics. Customers keep phone + OTP in app_user.
--   SUPER_ADMIN  everything, incl. catalog (tests/packages, cities, centres), admin accounts and the audit log
--   ADMIN        bookings, eMedics, coupons, slots, reports, customers, dashboard — not the catalog
--   EMEDIC       only the bookings assigned to them (status updates, report uploads)

CREATE TABLE staff_account (
    id                   uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    username             varchar(40)  NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9._-]{3,40}$'),
    password_hash        varchar(100) NOT NULL,                     -- BCrypt
    name                 varchar(100) NOT NULL,
    role                 varchar(12)  NOT NULL CHECK (role IN ('SUPER_ADMIN', 'ADMIN', 'EMEDIC')),
    emedic_id            uuid         UNIQUE REFERENCES emedic (id), -- the eMedic profile behind an EMEDIC login
    active               boolean      NOT NULL DEFAULT true,
    must_change_password boolean      NOT NULL DEFAULT false,         -- set when someone else chose the password
    failed_logins        integer      NOT NULL DEFAULT 0,
    locked_until         timestamptz,
    last_login_at        timestamptz,
    password_changed_at  timestamptz  NOT NULL,
    created_at           timestamptz  NOT NULL,
    updated_at           timestamptz  NOT NULL,
    CHECK ((role = 'EMEDIC') = (emedic_id IS NOT NULL))
);

-- Refresh tokens now belong to a customer or a staff account (exactly one).
ALTER TABLE refresh_token
    ALTER COLUMN user_id DROP NOT NULL,
    ADD COLUMN staff_id uuid REFERENCES staff_account (id) ON DELETE CASCADE,
    ADD CONSTRAINT ck_refresh_token_owner CHECK (num_nonnulls(user_id, staff_id) = 1);
CREATE INDEX ix_refresh_token_staff ON refresh_token (staff_id);

-- app_user is customers only now; staff roles live on staff_account.
ALTER TABLE app_user DROP COLUMN role;

-- Report uploads are made by staff.
ALTER TABLE lab_report DROP CONSTRAINT lab_report_uploaded_by_fkey;
UPDATE lab_report SET uploaded_by = NULL;
ALTER TABLE lab_report
    ADD CONSTRAINT lab_report_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES staff_account (id) ON DELETE SET NULL;

-- Timeline entries can come from an eMedic too.
ALTER TABLE booking_event DROP CONSTRAINT booking_event_actor_check;
ALTER TABLE booking_event
    ADD CONSTRAINT booking_event_actor_check CHECK (actor IN ('customer', 'system', 'ops', 'emedic'));

CREATE INDEX ix_booking_emedic ON booking (emedic_id, slot_date) WHERE emedic_id IS NOT NULL;

-- Who changed what in the admin dashboard.
CREATE TABLE audit_log (
    id             uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    at             timestamptz  NOT NULL,
    staff_id       uuid         REFERENCES staff_account (id) ON DELETE SET NULL,
    staff_username varchar(40)  NOT NULL,                      -- kept if the account is removed
    action         varchar(40)  NOT NULL,                      -- e.g. catalog.update, booking.assign
    entity         varchar(30)  NOT NULL,                      -- e.g. catalog_item, booking
    entity_id      varchar(120) NOT NULL,
    before         jsonb,
    after          jsonb
);

CREATE INDEX ix_audit_log_at ON audit_log (at DESC);
CREATE INDEX ix_audit_log_entity ON audit_log (entity, entity_id, at DESC);
