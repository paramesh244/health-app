-- Phone-number accounts, one-time login codes and refresh tokens.

CREATE TABLE app_user (
    id         uuid         PRIMARY KEY DEFAULT gen_random_uuid(),
    phone      varchar(10)  NOT NULL UNIQUE CHECK (phone ~ '^[6-9][0-9]{9}$'),
    name       varchar(100) NOT NULL DEFAULT '',
    email      varchar(254),
    role       varchar(10)  NOT NULL DEFAULT 'USER' CHECK (role IN ('USER', 'OPS', 'ADMIN')),
    created_at timestamptz  NOT NULL,
    updated_at timestamptz  NOT NULL
);

-- One row per code sent. Only the newest unconsumed row for a phone can be verified.
CREATE TABLE otp_challenge (
    id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    phone       varchar(10) NOT NULL,
    code_hash   varchar(100) NOT NULL,          -- BCrypt hash; the code itself is never stored
    expires_at  timestamptz NOT NULL,
    attempts    integer     NOT NULL DEFAULT 0,
    consumed_at timestamptz,
    created_at  timestamptz NOT NULL
);

CREATE INDEX ix_otp_challenge_phone_created ON otp_challenge (phone, created_at DESC);

-- Long-lived refresh tokens, rotated on every use. Only a SHA-256 hash is stored.
CREATE TABLE refresh_token (
    id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    uuid        NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
    token_hash varchar(64) NOT NULL UNIQUE,
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    created_at timestamptz NOT NULL
);

CREATE INDEX ix_refresh_token_user ON refresh_token (user_id);
