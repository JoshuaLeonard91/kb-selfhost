/*
  Warnings:

  - You are about to drop the column `jiraApiTokenEnc` on the `AppSettings` table. All the data in the column will be lost.
  - You are about to drop the column `jiraDomain` on the `AppSettings` table. All the data in the column will be lost.
  - You are about to drop the column `jiraEmail` on the `AppSettings` table. All the data in the column will be lost.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_AppSettings" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "logoUrl" TEXT,
    "faviconUrl" TEXT,
    "primaryColor" TEXT,
    "theme" TEXT DEFAULT 'dark',
    "articlesEnabled" BOOLEAN NOT NULL DEFAULT true,
    "servicesEnabled" BOOLEAN NOT NULL DEFAULT true,
    "ticketsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "discordLoginEnabled" BOOLEAN NOT NULL DEFAULT true,
    "tipsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "showServerIdField" BOOLEAN NOT NULL DEFAULT false,
    "showDiscordUserIdField" BOOLEAN NOT NULL DEFAULT false,
    "hygraphEndpoint" TEXT,
    "hygraphTokenEnc" TEXT,
    "hygraphWebhookSecretEnc" TEXT,
    "jiraConnected" BOOLEAN NOT NULL DEFAULT false,
    "jiraAuthMode" TEXT,
    "jiraCloudId" TEXT,
    "jiraCloudUrl" TEXT,
    "jiraAccessTokenEnc" TEXT,
    "jiraRefreshTokenEnc" TEXT,
    "jiraTokenExpiry" DATETIME,
    "jiraProjectKey" TEXT,
    "jiraProjectId" TEXT,
    "jiraServiceDeskId" TEXT,
    "jiraRequestTypeId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_AppSettings" ("articlesEnabled", "createdAt", "discordLoginEnabled", "faviconUrl", "hygraphEndpoint", "hygraphTokenEnc", "hygraphWebhookSecretEnc", "id", "jiraProjectKey", "jiraRequestTypeId", "jiraServiceDeskId", "logoUrl", "primaryColor", "servicesEnabled", "showDiscordUserIdField", "showServerIdField", "theme", "ticketsEnabled", "tipsEnabled", "updatedAt") SELECT "articlesEnabled", "createdAt", "discordLoginEnabled", "faviconUrl", "hygraphEndpoint", "hygraphTokenEnc", "hygraphWebhookSecretEnc", "id", "jiraProjectKey", "jiraRequestTypeId", "jiraServiceDeskId", "logoUrl", "primaryColor", "servicesEnabled", "showDiscordUserIdField", "showServerIdField", "theme", "ticketsEnabled", "tipsEnabled", "updatedAt" FROM "AppSettings";
DROP TABLE "AppSettings";
ALTER TABLE "new_AppSettings" RENAME TO "AppSettings";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
