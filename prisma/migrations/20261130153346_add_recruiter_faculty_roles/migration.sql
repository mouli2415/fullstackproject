-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Role" ADD VALUE 'RECRUITER';
ALTER TYPE "Role" ADD VALUE 'FACULTY';

-- AlterTable
ALTER TABLE "PreparationTask" ADD COLUMN     "assignedByFacultyId" INTEGER;

-- AlterTable
ALTER TABLE "RecruitmentDrive" ADD COLUMN     "createdByRecruiterId" INTEGER;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "approvalNote" TEXT,
ADD COLUMN     "approvalStatus" "ApprovalStatus" NOT NULL DEFAULT 'APPROVED',
ADD COLUMN     "approvedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "RecruiterProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "companyId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "designation" TEXT,
    "phone" TEXT,
    "approvalStatus" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RecruiterProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FacultyProfile" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "designation" TEXT,
    "employeeId" TEXT,
    "phone" TEXT,
    "approvalStatus" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FacultyProfile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FacultyStudentAssignment" (
    "id" SERIAL NOT NULL,
    "facultyId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "assignedById" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FacultyStudentAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FacultyFeedback" (
    "id" SERIAL NOT NULL,
    "facultyId" INTEGER NOT NULL,
    "studentId" INTEGER NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'general',
    "message" TEXT NOT NULL,
    "recommendation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FacultyFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RecruiterProfile_userId_key" ON "RecruiterProfile"("userId");

-- CreateIndex
CREATE INDEX "RecruiterProfile_companyId_idx" ON "RecruiterProfile"("companyId");

-- CreateIndex
CREATE INDEX "RecruiterProfile_approvalStatus_idx" ON "RecruiterProfile"("approvalStatus");

-- CreateIndex
CREATE UNIQUE INDEX "FacultyProfile_userId_key" ON "FacultyProfile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "FacultyProfile_employeeId_key" ON "FacultyProfile"("employeeId");

-- CreateIndex
CREATE INDEX "FacultyProfile_department_idx" ON "FacultyProfile"("department");

-- CreateIndex
CREATE INDEX "FacultyProfile_approvalStatus_idx" ON "FacultyProfile"("approvalStatus");

-- CreateIndex
CREATE INDEX "FacultyStudentAssignment_facultyId_idx" ON "FacultyStudentAssignment"("facultyId");

-- CreateIndex
CREATE INDEX "FacultyStudentAssignment_studentId_idx" ON "FacultyStudentAssignment"("studentId");

-- CreateIndex
CREATE UNIQUE INDEX "FacultyStudentAssignment_facultyId_studentId_key" ON "FacultyStudentAssignment"("facultyId", "studentId");

-- CreateIndex
CREATE INDEX "FacultyFeedback_facultyId_idx" ON "FacultyFeedback"("facultyId");

-- CreateIndex
CREATE INDEX "FacultyFeedback_studentId_idx" ON "FacultyFeedback"("studentId");

-- CreateIndex
CREATE INDEX "FacultyFeedback_createdAt_idx" ON "FacultyFeedback"("createdAt");

-- CreateIndex
CREATE INDEX "PreparationTask_assignedByFacultyId_idx" ON "PreparationTask"("assignedByFacultyId");

-- CreateIndex
CREATE INDEX "RecruitmentDrive_createdByRecruiterId_idx" ON "RecruitmentDrive"("createdByRecruiterId");

-- CreateIndex
CREATE INDEX "User_approvalStatus_idx" ON "User"("approvalStatus");

-- AddForeignKey
ALTER TABLE "RecruitmentDrive" ADD CONSTRAINT "RecruitmentDrive_createdByRecruiterId_fkey" FOREIGN KEY ("createdByRecruiterId") REFERENCES "RecruiterProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreparationTask" ADD CONSTRAINT "PreparationTask_assignedByFacultyId_fkey" FOREIGN KEY ("assignedByFacultyId") REFERENCES "FacultyProfile"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruiterProfile" ADD CONSTRAINT "RecruiterProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RecruiterProfile" ADD CONSTRAINT "RecruiterProfile_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacultyProfile" ADD CONSTRAINT "FacultyProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacultyStudentAssignment" ADD CONSTRAINT "FacultyStudentAssignment_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "FacultyProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacultyStudentAssignment" ADD CONSTRAINT "FacultyStudentAssignment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacultyFeedback" ADD CONSTRAINT "FacultyFeedback_facultyId_fkey" FOREIGN KEY ("facultyId") REFERENCES "FacultyProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FacultyFeedback" ADD CONSTRAINT "FacultyFeedback_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "StudentProfile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
