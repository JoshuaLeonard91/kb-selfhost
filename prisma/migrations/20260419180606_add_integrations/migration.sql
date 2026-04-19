-- AlterTable
ALTER TABLE "AppSettings" ADD COLUMN "hygraphEndpoint" TEXT;
ALTER TABLE "AppSettings" ADD COLUMN "hygraphTokenEnc" TEXT;
ALTER TABLE "AppSettings" ADD COLUMN "hygraphWebhookSecretEnc" TEXT;
ALTER TABLE "AppSettings" ADD COLUMN "jiraApiTokenEnc" TEXT;
ALTER TABLE "AppSettings" ADD COLUMN "jiraDomain" TEXT;
ALTER TABLE "AppSettings" ADD COLUMN "jiraEmail" TEXT;
ALTER TABLE "AppSettings" ADD COLUMN "jiraProjectKey" TEXT;
ALTER TABLE "AppSettings" ADD COLUMN "jiraRequestTypeId" TEXT;
ALTER TABLE "AppSettings" ADD COLUMN "jiraServiceDeskId" TEXT;
