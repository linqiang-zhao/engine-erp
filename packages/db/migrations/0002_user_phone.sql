ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "phone" text;

UPDATE "users" SET "phone" = '13800000001' WHERE "email" = 'admin@erp.local' AND "phone" IS NULL;
UPDATE "users" SET "phone" = '13800000002' WHERE "email" = 'superadmin@erp.local' AND "phone" IS NULL;

UPDATE "users" AS u
SET "phone" = v.generated_phone
FROM (
  SELECT "id", '1390000' || lpad(row_number() OVER (ORDER BY "created_at")::text, 4, '0') AS generated_phone
  FROM "users"
  WHERE "phone" IS NULL
) AS v
WHERE u."id" = v."id";

CREATE UNIQUE INDEX IF NOT EXISTS "users_phone_unique" ON "users" ("phone");
