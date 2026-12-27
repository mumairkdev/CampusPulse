
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const complaints = [
  {
    id: "CP-001",
    title: "Projector Not Working",
    department: "Computer Science",
    date: "24 Dec 2026",
    status: "In Progress",
  },
  {
    id: "CP-002",
    title: "Broken Classroom Chair",
    department: "Administration",
    date: "23 Dec 2026",
    status: "Pending",
  },
  {
    id: "CP-003",
    title: "AC Not Cooling",
    department: "Electrical",
    date: "22 Dec 2026",
    status: "Resolved",
  },
  {
    id: "CP-004",
    title: "Computer Lab Issue",
    department: "Computer Science",
    date: "21 Dec 2026",
    status: "Pending",
  },
];

const statusStyles = {
  "In Progress": "bg-blue-50 text-blue-700 ring-1 ring-blue-100",
  Pending: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
  Resolved: "bg-green-50 text-[#168447] ring-1 ring-green-100",
};

export default function RecentComplaints() {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Recent Complaints
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Track your latest submitted complaints.
          </p>
        </div>

        <Link
          href="/student/complaints"
          className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#168447] transition hover:bg-[#EAF7EF]"
        >
          View All
          <ArrowUpRight size={16} />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[650px] text-left text-sm">
          <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-6 py-4 font-semibold">Complaint</th>
              <th className="px-6 py-4 font-semibold">Department</th>
              <th className="px-6 py-4 font-semibold">Date</th>
              <th className="px-6 py-4 font-semibold">Status</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {complaints.map((complaint) => (
              <tr
                key={complaint.id}
                className="transition-colors hover:bg-[#F8FCF9]"
              >
                <td className="px-6 py-5">
                  <p className="font-semibold text-slate-800">
                    {complaint.title}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-400">
                    {complaint.id}
                  </p>
                </td>

                <td className="px-6 py-5 text-slate-600">
                  {complaint.department}
                </td>

                <td className="whitespace-nowrap px-6 py-5 text-slate-600">
                  {complaint.date}
                </td>

                <td className="px-6 py-5">
                  <span
                    className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[complaint.status]}`}
                  >
                    {complaint.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
