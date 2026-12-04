import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getSkillGapRows } from "@/lib/skillGapData";
import { computeReadiness } from "@/lib/readiness";
import { checkEligibility } from "@/lib/eligibility";
import StatCard from "@/app/components/StatCard";
import ReadinessBar from "@/app/components/ReadinessBar";
import { Badge, ELIGIBILITY_BADGE } from "@/app/components/ui";

export const dynamic = "force-dynamic";

export default async function StudentDashboard() {
  const user = await getCurrentUser();
  if (!user) return null;

  const profile = await prisma.studentProfile.findUnique({ where: { userId: user.id } });

  if (!profile) {
    return (
      <div className="max-w-xl rounded-lg border bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">Welcome to the Placement Portal</h1>
        <p className="mt-2 text-gray-600">Create your profile to see eligible drives and your readiness score.</p>
        <Link href="/student/profile" className="mt-4 inline-block rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
          Create profile
        </Link>
      </div>
    );
  }

  // Fetch APPROVED and ACTIVE drives visible to students
  const drives = await prisma.recruitmentDrive.findMany({
    where: { status: { in: ["APPROVED", "ACTIVE"] } },
    include: { company: true },
    orderBy: { createdAt: "desc" },
  });

  const analysed = await Promise.all(
    drives.map(async (d) => {
      const data = await getSkillGapRows(profile.id, d.id);
      const rows = data ? data.rows : [];
      return {
        drive: d,
        eligibility: checkEligibility(profile as Parameters<typeof checkEligibility>[0], d as Parameters<typeof checkEligibility>[1]),
        rows,
        readiness: computeReadiness(rows),
      };
    })
  );

  const eligibleCount = analysed.filter((a) => a.eligibility.status === "eligible").length;
  const gapSkills = new Set<string>();
  for (const a of analysed) for (const r of a.rows) if (r.status === "gap") gapSkills.add(r.skillName);

  const scored = analysed.filter((a) => a.readiness.score !== null);
  const best = scored.length
    ? scored.reduce((x, y) => ((y.readiness.score ?? 0) > (x.readiness.score ?? 0) ? y : x))
    : null;

  const [pendingCount, nextTasks, applicationCount, selectedApps, facultyFeedbacks] = await Promise.all([
    prisma.preparationTask.count({ where: { studentId: profile.id, status: "pending" } }),
    prisma.preparationTask.findMany({
      where: { studentId: profile.id, status: "pending" },
      include: { drive: { include: { company: true } } },
      orderBy: { id: "asc" },
      take: 5,
    }),
    prisma.application.count({ where: { studentId: profile.id } }),
    prisma.application.findMany({
      where: { studentId: profile.id, status: "SELECTED" },
      include: { drive: { include: { company: true } } },
    }),
    prisma.facultyFeedback.findMany({
      where: { studentId: profile.id },
      include: { faculty: { select: { name: true, department: true } } },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
  ]);

  // Profile completion score
  const fields = [
    profile.name,
    profile.branch,
    profile.graduationYear,
    profile.enrollmentNo,
    profile.phone,
    profile.cgpa !== null,
    profile.linkedinUrl,
    profile.githubUrl,
  ];
  const filled = fields.filter(Boolean).length;
  const profileCompletion = Math.round((filled / fields.length) * 100);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {profile.name}</h1>
          <p className="text-sm text-gray-500">
            {profile.branch} · Batch {profile.graduationYear ?? "—"} · CGPA {profile.cgpa ?? "Not set"}
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border bg-white px-4 py-2 shadow-sm">
          <div className="text-right">
            <p className="text-xs text-gray-500">Profile completion</p>
            <p className="text-lg font-bold text-blue-600">{profileCompletion}%</p>
          </div>
        </div>
      </div>

      {selectedApps.length > 0 && (
        <div className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-emerald-900">
          <p className="font-semibold">Placement Offer Confirmed</p>
          <p className="mt-1 text-sm">
            Selected for: {selectedApps.map((a) => `${a.drive.company.name} (${a.drive.jobRole})`).join(", ")}
          </p>
        </div>
      )}

      {facultyFeedbacks.length > 0 && (
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/60 p-4">
          <p className="text-sm font-semibold text-blue-900">Recent Faculty Mentor Feedback</p>
          <div className="mt-2 space-y-2">
            {facultyFeedbacks.map((fb) => (
              <div key={fb.id} className="rounded border border-blue-100 bg-white px-3 py-2 text-xs">
                <span className="font-semibold text-slate-800">
                  {fb.faculty.name} ({fb.faculty.department}):
                </span>{" "}
                <span className="text-slate-700">{fb.message}</span>
                {fb.recommendation && (
                  <p className="mt-1 font-medium text-blue-700">
                    Recommended: {fb.recommendation}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {!profile.academicVerified && (
        <p className="mt-4 rounded border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-800">
          ⚠️ Your academic records (CGPA, backlogs) have not been verified yet. Eligibility will show as pending until verified by the placement cell.
        </p>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Active Drives" value={String(drives.length)} />
        <StatCard label="Eligible For" value={profile.academicVerified ? String(eligibleCount) : "—"} />
        <StatCard label="Applied" value={String(applicationCount)} />
        <StatCard label="Skills to Improve" value={String(gapSkills.size)} />
        <StatCard label="Pending Tasks" value={String(pendingCount)} />
      </div>

      <div className="mt-6">
        {best && best.readiness.score !== null ? (
          <>
            <ReadinessBar score={best.readiness.score} />
            <p className="mt-1 text-xs text-gray-500">
              Best readiness: {best.drive.company.name} — {best.drive.jobRole}. This is an estimate based on your verified skills.
            </p>
          </>
        ) : (
          <div className="rounded-lg border bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Overall readiness score</p>
            <p className="mt-1 font-semibold text-gray-600">Not enough verified evidence yet</p>
            <p className="mt-1 text-sm text-gray-500">
              Add skill proofs on the Skills page. Your readiness score appears once enough skills are verified.
            </p>
          </div>
        )}
      </div>

      <h2 className="mt-8 mb-3 text-lg font-semibold">Active Drives</h2>
      {analysed.length === 0 ? (
        <p className="rounded-lg border bg-white p-4 text-gray-500">No active drives right now. Check back soon.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {analysed.slice(0, 6).map((a) => {
            const badge = ELIGIBILITY_BADGE[a.eligibility.status];
            return (
              <Link
                key={a.drive.id}
                href={`/student/companies/${a.drive.id}`}
                className="flex items-center justify-between rounded-lg border bg-white p-4 shadow-sm hover:bg-gray-50"
              >
                <div>
                  <p className="font-semibold">{a.drive.company.name}</p>
                  <p className="text-sm text-gray-500">
                    {a.drive.jobRole}
                    {a.drive.ctcLpa ? ` · ${a.drive.ctcLpa} LPA` : ""}
                    {a.drive.location ? ` · ${a.drive.location}` : ""}
                  </p>
                </div>
                <Badge tone={badge.tone}>{badge.text}</Badge>
              </Link>
            );
          })}
          {analysed.length > 6 && (
            <Link href="/student/companies" className="text-center text-sm text-blue-600 hover:underline">
              View all {analysed.length} drives →
            </Link>
          )}
        </div>
      )}

      <h2 className="mt-8 mb-3 text-lg font-semibold">Next Preparation Tasks</h2>
      {nextTasks.length === 0 ? (
        <p className="rounded-lg border bg-white p-4 text-gray-500">
          No pending tasks. Open a company page to generate a preparation plan.
        </p>
      ) : (
        <ul className="rounded-lg border bg-white text-sm shadow-sm">
          {nextTasks.map((t) => (
            <li key={t.id} className="border-b px-4 py-3 last:border-b-0">
              <span className="font-medium">{t.title}</span>
              {t.drive && (
                <span className="ml-2 text-xs text-gray-500">
                  ({t.drive.company.name} — {t.drive.jobRole})
                </span>
              )}
            </li>
          ))}
          {pendingCount > 5 && (
            <li className="px-4 py-3 text-blue-600">
              <Link href="/student/planner" className="hover:underline">View all {pendingCount} pending tasks →</Link>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
