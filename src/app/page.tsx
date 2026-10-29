import Sidebar from "@/app/components/Sidebar";
import Topbar from "@/app/components/Topbar";
import StatCard from "@/app/components/StatCard";
import CompanyCard from "@/app/components/CompanyCard";
import ReadinessBar from "@/app/components/ReadinessBar";
const drives = [
  { id: 1, name: "TCS", role: "Software Engineer", eligible: true },
  { id: 2, name: "Infosys", role: "Systems Engineer", eligible: true },
  { id: 3, name: "Google", role: "SDE Intern", eligible: false },
];
export default function Home() {
  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1">
        <Topbar title="Dashboard" />
        <main className="p-8">
        <div className="grid grid-cols-3 gap-4">
            <StatCard label="Eligible Drives" value="4" />
            <StatCard label="Readiness Score" value="68%" />
            <StatCard label="Skills to Improve" value="2" />
          </div>
          <div className="mt-4">
            <ReadinessBar score={68} />
          </div>
          <h2 className="mt-8 mb-4 text-lg font-semibold">Upcoming Drives</h2>
          <div className="flex flex-col gap-3">
            {drives.map((drive) => (
              <CompanyCard
                key={drive.id}
                name={drive.name}
                role={drive.role}
                eligible={drive.eligible}
              />
            ))}
          </div>
      </main>
    </div>
    </div>
  );
}