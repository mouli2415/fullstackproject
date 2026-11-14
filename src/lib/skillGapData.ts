import { prisma } from "@/lib/prisma";
import { analyzeSkillGap } from "@/lib/skillGap";

export async function getSkillGapRows(studentId: number, driveId: number) {
  const drive = await prisma.recruitmentDrive.findUnique({
    where: { id: driveId },
    include: { company: true, requirements: { include: { skill: true } } },
  });
  if (!drive) {
    return null;
  }

  const assessments = await prisma.assessmentResult.findMany({
    where: { studentId },
    orderBy: { takenAt: "desc" },
  });
  const latestScores: Record<number, number> = {};
  for (const a of assessments) {
    if (latestScores[a.skillId] === undefined) {
      latestScores[a.skillId] = a.score;
    }
  }

  const claims = await prisma.studentSkill.findMany({ where: { studentId } });
  const claimedLevels: Record<number, number> = {};
  for (const c of claims) {
    claimedLevels[c.skillId] = c.selfReportedLevel;
  }

  const rows = analyzeSkillGap(
    drive.requirements.map((r) => ({
      skillId: r.skillId,
      skillName: r.skill.name,
      requiredLevel: r.requiredLevel,
    })),
    latestScores,
    claimedLevels
  );

  return { drive, rows };
}