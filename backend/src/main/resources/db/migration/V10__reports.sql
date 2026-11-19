-- Lab reports: one per person per booking. Patient details are a snapshot taken from the booking, so editing a
-- family member later never changes a report. Customers only ever see published reports.

CREATE TABLE lab_report (
    id             uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    code           varchar(8)   NOT NULL UNIQUE,              -- public id shown to customers, e.g. RP4K9T2M
    booking_id     uuid         NOT NULL REFERENCES booking (id) ON DELETE CASCADE,
    booking_code   varchar(8)   NOT NULL,                     -- copy of booking.code (never changes)
    user_id        uuid         NOT NULL REFERENCES app_user (id),
    patient_id     uuid         NOT NULL,
    patient_name   varchar(100) NOT NULL,
    patient_age    integer      NOT NULL,
    patient_gender varchar(10)  NOT NULL,
    title          varchar(300) NOT NULL,                     -- the tests on this report, e.g. "Lipid Profile + HbA1c"
    doctor         varchar(150) NOT NULL,                     -- signing pathologist
    status         varchar(10)  NOT NULL CHECK (status IN ('draft', 'published')),
    collected_at   timestamptz  NOT NULL,
    reported_at    timestamptz,                               -- set when published
    created_at     timestamptz  NOT NULL,
    updated_at     timestamptz  NOT NULL,
    UNIQUE (booking_id, patient_id),
    CHECK (status = 'draft' OR reported_at IS NOT NULL)
);

CREATE INDEX ix_lab_report_user ON lab_report (user_id, reported_at DESC) WHERE status = 'published';

-- Measured values. Sections are shown in order of their first parameter's position.
CREATE TABLE report_parameter (
    id        uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id uuid          NOT NULL REFERENCES lab_report (id) ON DELETE CASCADE,
    section   varchar(100)  NOT NULL,                         -- e.g. "Complete Blood Count"
    position  integer       NOT NULL,
    name      varchar(150)  NOT NULL,
    value     numeric(12,4) NOT NULL,
    unit      varchar(30)   NOT NULL,
    low       numeric(12,4) NOT NULL,                         -- reference range
    high      numeric(12,4) NOT NULL,
    note      varchar(500),                                   -- pathologist's comment
    CHECK (low <= high),
    UNIQUE (report_id, position)
);
