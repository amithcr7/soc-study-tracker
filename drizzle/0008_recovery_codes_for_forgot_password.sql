ALTER TABLE users ADD COLUMN recovery_code_hash text;
--> statement-breakpoint
ALTER TABLE users ADD COLUMN recovery_code_created_at integer;
--> statement-breakpoint
CREATE TABLE password_reset_attempts (
  email_hash text PRIMARY KEY NOT NULL,
  fails integer DEFAULT 0 NOT NULL,
  locked_until integer,
  updated_at integer NOT NULL
);
