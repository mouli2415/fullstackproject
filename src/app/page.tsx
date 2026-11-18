import { redirect } from "next/navigation";
import Sidebar from "@/app/components/Sidebar";
import Topbar from "@/app/components/Topbar";
import StatCard from "@/app/components/StatCard";
import CompanyCard from "@/app/components/CompanyCard";
import ReadinessBar from "@/app/components/ReadinessBar";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

async function getDrives() {
  try {
    return await prisma.recruitmentDrive.findMany({
      include: { company: true },
      orderBy: { createdAt: "desc" },
    });
  } catch (error) {
    console.error(error);
    return null;
  }
}

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const drives = await getDrives();

  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1">
        <Topbar title="Dashboard" />
        <main className="p-8">
          <div className="grid grid-cols-3 gap-4">
            <StatCard
              label="Open Drives"
              value={drives ? String(drives.length) : "-"}
            />
            <StatCard label="Readiness Score" value="68%" />
            <StatCard label="Skills to Improve" value="2" />
          </div>

          <div className="mt-4">
            <ReadinessBar score={68} />
          </div>

          <h2 className="mt-8 mb-4 text-lg font-semibold">Upcoming Drives</h2>

          {drives === null && (
            <p className="text-red-600">Could not load drives</p>
          )}
          {drives && drives.length === 0 && (
            <p className="text-gray-500">No drives added yet.</p>
          )}
          {drives && drives.length > 0 && (
            <div className="flex flex-col gap-3">
              {drives.map((drive) => (
                <CompanyCard
                  key={drive.id}
                  name={drive.company.name}
                  role={drive.jobRole}
                  minCgpa={drive.minCgpa}
                  maxActiveBacklogs={drive.maxActiveBacklogs}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}