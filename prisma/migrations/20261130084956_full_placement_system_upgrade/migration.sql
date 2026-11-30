-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ApplicationStatus" ADD VALUE 'UNDER_REVIEW';
ALTER TYPE "ApplicationStatus" ADD VALUE 'INTERVIEW';
ALTER TYPE "ApplicationStatus" ADD VALUE 'WITHDRAWN';

-- DropForeignKey
ALTER TABLE "AssessmentResult" DROP CONSTRAINT "AssessmentResult_studentId_fkey";

-- DropForeignKey
ALTER TABLE "DriveRequirement" DROP CONSTRAINT "DriveRequirement_driveId_fkey";

-- DropForeignKey
ALTER TABLE "PreparationTask" DROP CONSTRAINT "PreparationTask_driveId_fkey";

-- DropForeignKey
ALTER TABLE "PreparationTask" DROP CONSTRAINT "PreparationTask_studentId_fkey";

-- DropForeignKey
ALTER TABLE "SkillProof" DROP CONSTRAINT "SkillProof_studentId_fkey";

-- DropForeignKey
ALTER TABLE "StudentProfile" DROP CONSTRAINT "StudentProfile_userId_fkey";

-- DropForeignKey
ALTER TABLE "StudentSkill" DROP CONSTRAINT "StudentSkill_studentId_fkey";

-- AlterTable
ALTER TABLE "Company" ADD COLUMN     "description" TEXT,
ADD COLUMN     "hrContact" TEXT,
ADD COLUMN     "hrEmail" TEXT,
ADD COLUMN     "industry" TEXT,
ADD COLUMN     "location" TEXT,
ADD COLUMN     "logoUrl" TEXT,
ADD COLUMN     "status" TEXT NOT NULL DEFAULT 'active',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "website" TEXT;

-- AlterTable
ALTER TABLE "PreparationTask" ADD COLUMN     "description" TEXT,
ADD COLUMN     "dueDate" TIMESTAMP(3),
ADD COLUMN     "isCustom" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "driveId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "RecruitmentDrive" ADD COLUMN     "driveDate" TIMESTAMP(3),
ADD COLUMN     "eligibleBranches" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "eligibleGradYears" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
ADD COLUMN     "jobType" TEXT DEFAULT 'Full-time',
ADD COLUMN     "minTenthPercent" DOUBLE PRECISION,
ADD COLUMN     "minTwelfthPercent" DOUBLE PRECISION,
ADD COLUMN     "openDate" TIMESTAMP(3),
ADD COLUMN     "vacancies" INTEGER,
ADD COLUMN     "workMode" TEXT DEFAULT 'On-site',
ALTER COLUMN "status" SET DEFAULT 'ACTIVE';

-- AlterTable
ALTER TABLE "StudentProfile" ADD COLUMN     "githubUrl" TEXT,
ADD COLUMN     "graduationYear" INTEGER,
ADD COLUMN     "linkedinUrl" TEXT,
ADD COLUMN     "portfolioUrl" TEXT,
ADD COLUMN     "resumeUrl" TEXT,
ADD COLUMN     "tenthPercent" DOUBLE PRECISION,
ADD COLUMN     "twelfthPercent" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "Notification" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'info',
    "link" TEXT,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Notification_userId_isRead_idx" ON "Notification"("userId", "isRead");

-- CreateIndex
CREATE INDEX "Notification_createdAt_idx" ON "Notification"("createdAt");

-- CreateIndex
CREATE INDEX "Application_driveId_status_idx" ON "Application"("driveId", "status");

-- CreateIndex
CREATE INDEX "Application_studentId_idx" ON "Application"("studentId");

-- CreateIndex
CREATE INDEX "ApplicationHistory_applicationId_idx" ON "ApplicationHistory"("applicationId");

-- CreateIndex
CREATE INDEX "AssessmentResult_studentId_skillId_idx" ON "AssessmentResult"("studentId", "skillId");

-- CreateIndex
CREATE INDEX "Company_status_idx" ON "Company"("status");

-- CreateIndex
CREATE INDEX "Company_industry_idx" ON "Company"("industry");

-- CreateIndex
CREATE INDEX "DriveRequirement_driveId_idx" ON "DriveRequirement"("driveId");

-- CreateIndex
CREATE INDEX "PreparationTask_studentId_status_idx" ON "PreparationTask"("studentId", "status");

-- CreateIndex
CREATE INDEX "PreparationTask_dueDate_idx" ON "PreparationTask"("dueDate");

-- CreateIndex
CREATE INDEX "RecruitmentDrive_companyId_idx" ON "RecruitmentDrive"("companyId");

-- CreateIndex
CREATE INDEX "RecruitmentDrive_status_idx" ON "RecruitmentDrive"("status");

-- CreateIndex
CREATE INDEX "RecruitmentDrive_lastDate_idx" ON "RecruitmentDrive"("lastDate");

-- CreateIndex
CREATE INDEX "SkillProof_studentId_status_idx" ON "SkillProof"("studentId", "status");

-- CreateIndex
CREATE INDEX "SkillProof_skillId_idx" ON "SkillProof"("skillId");

-- CreateIndex
CREATE INDEX "StudentProfile_branch_idx" ON "StudentProfile"("branch");

-- CreateIndex
CREATE INDEX "StudentProfile_graduationYear_idx" ON "StudentProfile"("graduationYear");

-- CreateIndex
CREATE INDEX "StudentProfile_academicVerified_idx" ON "StudentProfile"("academicVerified");

-- CreateIndex
CREATE INDEX "StudentSkill_studentId_idx" ON "StudentSkill"("studentId");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_isActive_idx" ON "User"("isActive");

-- AddForeignKey
ALTER TABLE "StudentProfile" ADD CONSTRAINT "StudentProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SkillProof" ADD CONSTRAINT "SkillProof_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DriveRequirement" ADD CONSTRAINT "DriveRequirement_driveId_fkey" FOREIGN KEY ("driveId") REFERENCES "RecruitmentDrive"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentSkill" ADD CONSTRAINT "StudentSkill_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssessmentResult" ADD CONSTRAINT "AssessmentResult_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreparationTask" ADD CONSTRAINT "PreparationTask_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreparationTask" ADD CONSTRAINT "PreparationTask_driveId_fkey" FOREIGN KEY ("driveId") REFERENCES "RecruitmentDrive"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
