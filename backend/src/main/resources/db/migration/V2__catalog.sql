-- Catalog: lab tests and health packages, plus the browse categories.
-- Reference-data IDs are stable text keys (e.g. 't-lipid-profile', 'p-full-body-essential') that match
-- the frontend's IDs, so carts and bookings refer to the same item in mock and API mode.

CREATE TABLE catalog_item (
    id               varchar(120)  PRIMARY KEY,
    kind             varchar(10)   NOT NULL CHECK (kind IN ('test', 'package')),
    slug             varchar(120)  NOT NULL,
    name             varchar(200)  NOT NULL,
    description      text          NOT NULL,
    mrp              numeric(10,2) NOT NULL CHECK (mrp >= 0),
    price            numeric(10,2) NOT NULL CHECK (price >= 0),
    parameter_count  integer       NOT NULL DEFAULT 0,
    tat_hours        integer       NOT NULL,
    fasting_hours    integer       NOT NULL DEFAULT 0,
    samples          text[]        NOT NULL DEFAULT '{}',
    systems          text[]        NOT NULL DEFAULT '{}',
    conditions       text[]        NOT NULL DEFAULT '{}',
    audience         text[]        NOT NULL DEFAULT '{}',
    parameter_groups jsonb         NOT NULL DEFAULT '[]',
    who_should_take  text[]        NOT NULL DEFAULT '{}',
    preparation      text[]        NOT NULL DEFAULT '{}',
    popular          boolean       NOT NULL DEFAULT false,
    seasonal         boolean       NOT NULL DEFAULT false,
    featured         boolean       NOT NULL DEFAULT false,
    badge            varchar(40),
    rating           numeric(2,1),
    bookings_count   integer       NOT NULL DEFAULT 0,
    sort_order       integer       NOT NULL DEFAULT 0,
    active           boolean       NOT NULL DEFAULT true,
    created_at       timestamptz   NOT NULL DEFAULT now(),
    updated_at       timestamptz   NOT NULL DEFAULT now(),
    CONSTRAINT uq_catalog_item_kind_slug UNIQUE (kind, slug)
);

CREATE INDEX ix_catalog_item_active_kind ON catalog_item (active, kind);

CREATE TABLE body_system (
    slug       varchar(60)  PRIMARY KEY,
    name       varchar(100) NOT NULL,
    icon       varchar(40)  NOT NULL,
    blurb      varchar(200) NOT NULL,
    sort_order integer      NOT NULL DEFAULT 0
);

CREATE TABLE health_condition (
    slug       varchar(60)  PRIMARY KEY,
    name       varchar(100) NOT NULL,
    icon       varchar(40)  NOT NULL,
    blurb      varchar(200) NOT NULL,
    tone       varchar(10)  NOT NULL CHECK (tone IN ('teal', 'coral', 'gold', 'sand')),
    sort_order integer      NOT NULL DEFAULT 0
);

CREATE TABLE audience_tile (
    slug        varchar(20)   PRIMARY KEY CHECK (slug IN ('women', 'men', 'seniors', 'kids')),
    name        varchar(100)  NOT NULL,
    blurb       varchar(200)  NOT NULL,
    starting_at numeric(10,2) NOT NULL,
    icon        varchar(40)   NOT NULL,
    focus       text[]        NOT NULL DEFAULT '{}',
    sort_order  integer       NOT NULL DEFAULT 0
);
