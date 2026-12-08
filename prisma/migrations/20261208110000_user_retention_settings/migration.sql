ALTER TABLE "User"
ADD COLUMN "autoLogoutEnabled" BOOLEAN;

ALTER TABLE "AppSetting"
ADD COLUMN "userAutoDeletionEnabled" BOOLEAN NOT NULL DEFAULT true;
