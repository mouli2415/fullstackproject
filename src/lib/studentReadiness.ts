import { analyzeSkillGap } from "@/lib/skillGap";
import { computeReadiness, type ReadinessBand } from "@/lib/readiness";

export type StudentEvidenceInput = {
  assessments: { skillId: number; score: number; skill: { name: string } }[];
  proofs: { skillId: number; level: number; status: string; skill: { name: string } }[];
  skills: { skillId: number; selfReportedLevel: number; skill: { name: string } }[];
};

export type DriveReqInput = {
  id: number;
  jobRole: string;
  companyName: string;
  requirements: { skillId: number; skillName: string; requiredLevel: number }[];
};

export type OverallReadinessSummary = {
  score: number;
  band: ReadinessBand;
  averageAssessmentScore: number | null;
  verifiedProofsCount: number;
  claimedSkillsCount: number;
  weakSkills: string[];
  missingSkills: string[];
};

export function computeStudentOverallReadiness(
  student: StudentEvidenceInput,
  drives: DriveReqInput[]
): OverallReadinessSummary {
  const latestScores: Record<number, number> = {};
  const skillNamesById: Record<number, string> = {};
  for (const a of student.assessments) {
    if (latestScores[a.skillId] === undefined) {
      latestScores[a.skillId] = a.score;
      skillNamesById[a.skillId] = a.skill.name;
    }
  }

  const claimedLevels: Record<number, number> = {};
  for (const s of student.skills) {
    claimedLevels[s.skillId] = s.selfReportedLevel;
    skillNamesById[s.skillId] = s.skill.name;
  }

  const verifiedLevels: Record<number, number> = {};
  const pendingSkillIds: number[] = [];
  let verifiedProofsCount = 0;
  for (const p of student.proofs) {
    skillNamesById[p.skillId] = p.skill.name;
    if (p.status === "verified") {
      verifiedProofsCount++;
      verifiedLevels[p.skillId] = Math.max(verifiedLevels[p.skillId] ?? 0, p.level);
    } else if (p.status === "pending") {
      pendingSkillIds.push(p.skillId);
    }
  }

  const weakSet = new Set<string>();
  const missingSet = new Set<string>();

  for (const [sidStr, score] of Object.entries(latestScores)) {
    if (score < 60) {
      const name = skillNamesById[Number(sidStr)];
      if (name) weakSet.add(name);
    }
  }

  const driveScores: number[] = [];
  for (const d of drives) {
    if (d.requirements.length === 0) continue;
    const rows = analyzeSkillGap(d.requirements, latestScores, claimedLevels, {
      verifiedLevels,
      pendingSkillIds,
    });
    const res = computeReadiness(rows);
    if (res.score !== null) {
      driveScores.push(res.score);
    }
    for (const r of rows) {
      if (r.status === "gap") weakSet.add(r.skillName);
      if (r.status === "no_evidence" || r.status === "unverified") missingSet.add(r.skillName);
    }
  }

  const scoreValues = Object.values(latestScores);
  const averageAssessmentScore =
    scoreValues.length > 0
      ? Math.round(scoreValues.reduce((acc, s) => acc + s, 0) / scoreValues.length)
      : null;

  let score = 0;
  if (driveScores.length > 0) {
    score = Math.round(driveScores.reduce((acc, s) => acc + s, 0) / driveScores.length);
  } else if (averageAssessmentScore !== null) {
    const proofBonus = Math.min(verifiedProofsCount * 5, 15);
    score = Math.min(100, Math.round(averageAssessmentScore * 0.85 + proofBonus));
  } else if (verifiedProofsCount > 0) {
    score = Math.min(75, verifiedProofsCount * 20);
  }

  let band: ReadinessBand = "insufficient";
  if (scoreValues.length === 0 && verifiedProofsCount === 0) {
    band = "insufficient";
  } else if (score >= 75) {
    band = "strong";
  } else if (score >= 50) {
    band = "developing";
  } else {
    band = "needs_work";
  }

  return {
    score,
    band,
    averageAssessmentScore,
    verifiedProofsCount,
    claimedSkillsCount: student.skills.length,
    weakSkills: Array.from(weakSet).slice(0, 6),
    missingSkills: Array.from(missingSet).slice(0, 6),
  };
}
