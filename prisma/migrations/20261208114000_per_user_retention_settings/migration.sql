ALTER TABLE "User"
ADD COLUMN "autoDeletionEnabled" BOOLEAN NOT NULL DEFAULT true;

UPDATE "User"
SET "autoDeletionEnabled" = COALESCE(
    (SELECT "userAutoDeletionEnabled" FROM "AppSetting" WHERE "id" = 'global'),
    true
);

UPDATE "User"
SET "autoLogoutEnabled" = COALESCE(
    "autoLogoutEnabled",
    (SELECT "userSessionTimeoutEnabled" FROM "AppSetting" WHERE "id" = 'global'),
    false
);

ALTER TABLE "User"
ALTER COLUMN "autoLogoutEnabled" SET DEFAULT false,
ALTER COLUMN "autoLogoutEnabled" SET NOT NULL;
