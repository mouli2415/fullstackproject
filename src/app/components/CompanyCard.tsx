export default function CompanyCard({
  name,
  role,
  minCgpa,
  maxActiveBacklogs,
}: {
  name: string;
  role: string;
  minCgpa: number;
  maxActiveBacklogs: number;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border bg-white p-4 shadow-sm">
      <div>
        <p className="font-semibold">{name}</p>
        <p className="text-sm text-gray-500">{role}</p>
      </div>
      <div className="text-right text-sm text-gray-600">
        <p>Min CGPA: {minCgpa}</p>
        <p>Max backlogs: {maxActiveBacklogs}</p>
      </div>
    </div>
  );
}