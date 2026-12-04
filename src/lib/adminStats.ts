import { prisma } from "@/lib/prisma";
import { analyzeSkillGap } from "@/lib/skillGap";
import { computeReadiness } from "@/lib/readiness";
import { checkEligibility } from "@/lib/eligibility";

type NumMap = Record<number, number>;

export async function getAdminStats() {
  const [
    students,
    companiesCount,
    drives,
    assessments,
    proofs,
    claims,
    taskRows,
    applicationRows,
    pendingRecruiters,
    approvedRecruiters,
    pendingFaculty,
    approvedFaculty,
  ] = await Promise.all([
    prisma.studentProfile.findMany({
      select: {
        id: true, cgpa: true, activeBacklogs: true, academicVerified: true,
        branch: true, graduationYear: true, tenthPercent: true, twelfthPercent: true,
      },
    }),
    prisma.company.count(),
    prisma.recruitmentDrive.findMany({
      include: {
        company: { select: { name: true } },
        requirements: { include: { skill: { select: { name: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.assessmentResult.findMany({ orderBy: { takenAt: "desc" } }),
    prisma.skillProof.findMany({ where: { status: { in: ["pending", "verified"] } } }),
    prisma.studentSkill.findMany(),
    prisma.preparationTask.findMany({ select: { status: true } }),
    prisma.application.findMany({ select: { status: true } }),
    prisma.recruiterProfile.count({ where: { approvalStatus: "PENDING" } }),
    prisma.recruiterProfile.count({ where: { approvalStatus: "APPROVED" } }),
    prisma.facultyProfile.count({ where: { approvalStatus: "PENDING" } }),
    prisma.facultyProfile.count({ where: { approvalStatus: "APPROVED" } }),
  ]);

  const scores = new Map<number, NumMap>();
  for (const a of assessments) {
    const m = scores.get(a.studentId) ?? {};
    if (m[a.skillId] === undefined) m[a.skillId] = a.score;
    scores.set(a.studentId, m);
  }

  const claimed = new Map<number, NumMap>();
  for (const c of claims) {
    const m = claimed.get(c.studentId) ?? {};
    m[c.skillId] = c.selfReportedLevel;
    claimed.set(c.studentId, m);
  }

  const verified = new Map<number, NumMap>();
  const pending = new Map<number, number[]>();
  for (const p of proofs) {
    if (p.status === "verified") {
      const m = verified.get(p.studentId) ?? {};
      m[p.skillId] = Math.max(m[p.skillId] ?? 0, p.level);
      verified.set(p.studentId, m);
    } else {
      pending.set(p.studentId, [...(pending.get(p.studentId) ?? []), p.skillId]);
    }
  }

  const readiness = { strong: 0, developing: 0, needs_work: 0, insufficient: 0 };
  const gapStudents = new Map<string, Set<number>>();
  const perDrive: {
    driveId: number;
    company: string;
    jobRole: string;
    status: string;
    eligible: number;
    notEligible: number;
    unverified: number;
    applications: number;
  }[] = [];

  for (const d of drives) {
    let eligible = 0;
    let notEligible = 0;
    let unverified = 0;
    const reqs = d.requirements.map((r) => ({
      skillId: r.skillId,
      skillName: r.skill.name,
      requiredLevel: r.requiredLevel,
    }));

    for (const s of students) {
      const e = checkEligibility(s, d);
      if (e.status === "eligible") eligible++;
      else if (e.status === "not_eligible") notEligible++;
      else unverified++;

      if (reqs.length > 0) {
        const rows = analyzeSkillGap(reqs, scores.get(s.id) ?? {}, claimed.get(s.id) ?? {}, {
          verifiedLevels: verified.get(s.id) ?? {},
          pendingSkillIds: pending.get(s.id) ?? [],
        });
        readiness[computeReadiness(rows).band]++;
        for (const r of rows) {
          if (r.status === "gap") {
            const set = gapStudents.get(r.skillName) ?? new Set<number>();
            set.add(s.id);
            gapStudents.set(r.skillName, set);
          }
        }
      }
    }

    perDrive.push({
      driveId: d.id,
      company: d.company.name,
      jobRole: d.jobRole,
      status: d.status,
      eligible,
      notEligible,
      unverified,
      applications: 0, // Will be replaced below
    });
  }

  // Get application counts per drive
  const appsByDrive = await prisma.application.groupBy({
    by: ["driveId"],
    _count: { id: true },
  });
  const appCountMap = new Map(appsByDrive.map((a) => [a.driveId, a._count.id]));
  for (const d of perDrive) {
    d.applications = appCountMap.get(d.driveId) ?? 0;
  }

  const commonGaps = Array.from(gapStudents.entries())
    .map(([skill, set]) => ({ skill, students: set.size }))
    .sort((a, b) => b.students - a.students)
    .slice(0, 5);

  // Drive status breakdown
  const drivesByStatus = {
    PENDING: drives.filter((d) => d.status === "PENDING").length,
    APPROVED: drives.filter((d) => d.status === "APPROVED").length,
    REJECTED: drives.filter((d) => d.status === "REJECTED").length,
    ACTIVE: drives.filter((d) => d.status === "ACTIVE").length,
    UPCOMING: drives.filter((d) => d.status === "UPCOMING").length,
    CLOSED: drives.filter((d) => d.status === "CLOSED").length,
    COMPLETED: drives.filter((d) => d.status === "COMPLETED").length,
    DRAFT: drives.filter((d) => d.status === "DRAFT").length,
  };

  return {
    totals: {
      students: students.length,
      verifiedStudents: students.filter((s) => s.academicVerified).length,
      companies: companiesCount,
      drives: drives.length,
      activeDrives: drivesByStatus.ACTIVE + drivesByStatus.APPROVED,
      pendingDrives: drivesByStatus.PENDING,
      pendingProofs: proofs.filter((p) => p.status === "pending").length,
      tasksDone: taskRows.filter((t) => t.status === "done").length,
      tasksTotal: taskRows.length,
      applications: applicationRows.length,
      shortlisted: applicationRows.filter((a) => a.status === "SHORTLISTED" || a.status === "INTERVIEW").length,
      selected: applicationRows.filter((a) => a.status === "SELECTED").length,
      rejected: applicationRows.filter((a) => a.status === "REJECTED").length,
      pendingRecruiters,
      approvedRecruiters,
      pendingFaculty,
      approvedFaculty,
    },
    drivesByStatus,
    perDrive,
    readiness,
    commonGaps,
  };
}
