-- Serviceable cities, walk-in collection centres and discount coupons.

CREATE TABLE city (
    slug             varchar(60)  PRIMARY KEY,
    name             varchar(100) NOT NULL,
    areas            text[]       NOT NULL DEFAULT '{}',
    pincode_prefixes text[]       NOT NULL DEFAULT '{}',
    sort_order       integer      NOT NULL DEFAULT 0,
    active           boolean      NOT NULL DEFAULT true
);

CREATE TABLE centre (
    id          varchar(40)  PRIMARY KEY,
    city_slug   varchar(60)  NOT NULL REFERENCES city (slug),
    name        varchar(150) NOT NULL,
    address     varchar(300) NOT NULL,
    area        varchar(100) NOT NULL,
    timings     varchar(100) NOT NULL,
    phone       varchar(30)  NOT NULL,
    distance_km numeric(5,1) NOT NULL DEFAULT 0,
    rating      numeric(2,1) NOT NULL DEFAULT 0,
    facilities  text[]       NOT NULL DEFAULT '{}',
    sort_order  integer      NOT NULL DEFAULT 0,
    active      boolean      NOT NULL DEFAULT true
);

CREATE INDEX ix_centre_city ON centre (city_slug);

CREATE TABLE coupon (
    code           varchar(30)   PRIMARY KEY,
    title          varchar(150)  NOT NULL,
    description    varchar(300)  NOT NULL,
    discount_type  varchar(10)   NOT NULL CHECK (discount_type IN ('percent', 'flat')),
    discount_value numeric(10,2) NOT NULL CHECK (discount_value > 0),
    max_discount   numeric(10,2),
    min_order      numeric(10,2) NOT NULL DEFAULT 0,
    active         boolean       NOT NULL DEFAULT true,
    valid_from     timestamptz,
    valid_to       timestamptz,
    sort_order     integer       NOT NULL DEFAULT 0
);
