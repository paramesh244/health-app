-- Staff usernames may be email addresses (e.g. name@example.com): allow '@' and '+', up to 100 characters.
ALTER TABLE staff_account ALTER COLUMN username TYPE varchar(100);
ALTER TABLE staff_account DROP CONSTRAINT staff_account_username_check;
ALTER TABLE staff_account ADD CONSTRAINT staff_account_username_check CHECK (username ~ '^[a-z0-9._@+-]{3,100}$');

ALTER TABLE audit_log ALTER COLUMN staff_username TYPE varchar(100);
