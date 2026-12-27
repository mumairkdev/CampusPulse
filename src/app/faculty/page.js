
import DashboardSidebar from "@/components/layout/dashboard-sidebar";
import DashboardHeader from "@/components/layout/dashboard-header";
import DashboardStats from "@/components/layout/dashboard-stats";
import Link from "next/link";
import {
  Plus,
  ArrowUpRight,
  MessageSquareText,
  ChevronRight,
} from "lucide-react";

const facultyComplaints = [
  {
    id: "FC-001",
    title: "Projector Not Working",
    department: "Computer Science",
    date: "26 Dec 2026",
    status: "In Progress",
  },
  {
    id: "FC-002",
    title: "Air Conditioning Issue",
    department: "Computer Science",
    date: "24 Dec 2026",
    status: "Under Review",
  },
  {
    id: "FC-003",
    title: "Classroom Chair Broken",
    department: "Management Sciences",
    date: "22 Dec 2026",
    status: "Resolved",
  },
];

const statusStyles = {
  "In Progress": "bg-blue-50 text-blue-700",
  "Under Review": "bg-amber-50 text-amber-700",
  Resolved: "bg-green-50 text-[#168447]",
};

export default function FacultyDashboard() {
  return (
<div className="flex min-h-screen flex-col bg-[#F5FAFD] md:flex-row">
        <DashboardSidebar />

      <main className="min-w-0 flex-1">
        <DashboardHeader />

        <div className="space-y-7 p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Dashboard Overview
              </h2>
              <p className="mt-2 text-slate-500">
                Monitor your submitted campus complaints.
              </p>
            </div>

            <Link
              href="/faculty/submit"
              className="flex items-center gap-2 rounded-xl bg-[#22A957] px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-green-200 transition-all hover:bg-[#168447] hover:shadow-md"
            >
              <Plus size={18} />
              Submit New Complaint
            </Link>
          </div>

          <DashboardStats />

          <section className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Recent Complaints
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Your recently submitted complaints.
                </p>
              </div>

              <Link
                href="/faculty/complaints"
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
                  {facultyComplaints.map((complaint) => (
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

          {/* Communication with Management */}
          <section className="flex flex-col gap-5 rounded-2xl border border-green-100 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#EAF7EF]">
                <MessageSquareText
                  size={24}
                  className="text-[#168447]"
                />
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Communication with Management
                </h3>
                <p className="mt-1 max-w-xl text-sm leading-6 text-slate-500">
                  Have a question or concern? Communicate directly with
                  university management and keep track of your conversations.
                </p>
              </div>
            </div>

            <Link
              href="/faculty/messages"
              className="flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#22A957] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#168447]"
            >
              Open Messages
              <ChevronRight size={18} />
            </Link>
          </section>
        </div>
      </main>
    </div>
  );
}
