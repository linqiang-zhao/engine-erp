ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "data_scope" "data_scope" NOT NULL DEFAULT 'SELF';--> statement-breakpoint
UPDATE "users" SET "data_scope" = CASE
  WHEN "role" IN ('super_admin', 'admin') THEN 'ALL'
  WHEN "role" = 'manager' THEN 'DEPT_AND_BELOW'
  ELSE 'SELF'
END::"data_scope";
