import { scoreToLevel } from "@/lib/levels";

export type GapStatus = "met" | "gap" | "unverified" | "no_evidence";

export type SkillGapRow = {
  skillId: number;
  skillName: string;
  requiredLevel: number;
  latestScore: number | null;
  provenLevel: number | null;
  claimedLevel: number | null;
  status: GapStatus;
};

export function analyzeSkillGap(
  requirements: { skillId: number; skillName: string; requiredLevel: number }[],
  latestScores: Record<number, number>,
  claimedLevels: Record<number, number>
): SkillGapRow[] {
  return requirements.map((req) => {
    const score = latestScores[req.skillId];
    const claimed = claimedLevels[req.skillId];

    let status: GapStatus;
    let provenLevel: number | null = null;

    if (score !== undefined) {
      provenLevel = scoreToLevel(score);
      status = provenLevel >= req.requiredLevel ? "met" : "gap";
    } else if (claimed !== undefined) {
      status = "unverified";
    } else {
      status = "no_evidence";
    }

    return {
      skillId: req.skillId,
      skillName: req.skillName,
      requiredLevel: req.requiredLevel,
      latestScore: score !== undefined ? score : null,
      provenLevel,
      claimedLevel: claimed !== undefined ? claimed : null,
      status,
    };
  });
}