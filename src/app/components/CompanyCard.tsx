export default function CompanyCard({
  name,
  role,
  eligible,
}: {
  name: string;
  role: string;
  eligible: boolean;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border bg-white p-4 shadow-sm">
      <div>
        <p className="font-semibold">{name}</p>
        <p className="text-sm text-gray-500">{role}</p>
      </div>
      <span
        className={
          eligible
            ? "rounded-full bg-green-100 px-3 py-1 text-sm text-green-700"
            : "rounded-full bg-red-100 px-3 py-1 text-sm text-red-700"
        }
      >
        {eligible ? "Eligible" : "Not Eligible"}
      </span>
    </div>
  );
}