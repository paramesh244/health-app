-- Baseline migration: enables gen_random_uuid() for UUID primary keys in later migrations.
CREATE EXTENSION IF NOT EXISTS pgcrypto;
