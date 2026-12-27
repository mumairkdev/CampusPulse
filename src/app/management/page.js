
import DashboardSidebar from "@/components/layout/dashboard-sidebar";
import DashboardHeader from "@/components/layout/dashboard-header";
import {
  ClipboardList,
  Clock,
  RefreshCw,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";

const complaints = [
  {
    id: "CP-001",
    title: "Projector Not Working",
    submittedBy: "Ali Ahmed",
    role: "Student",
    department: "Computer Science",
    date: "24 Dec 2026",
    priority: "High",
    status: "In Progress",
  },
  {
    id: "FC-001",
    title: "Air Conditioning Issue",
    submittedBy: "Ahmed Khan",
    role: "Faculty",
    department: "Business Administration",
    date: "23 Dec 2026",
    priority: "Medium",
    status: "Pending",
  },
  {
    id: "CP-002",
    title: "Broken Classroom Chair",
    submittedBy: "Hassan Ali",
    role: "Student",
    department: "Electrical Engineering",
    date: "22 Dec 2026",
    priority: "Low",
    status: "Resolved",
  },
  {
    id: "FC-002",
    title: "Computer Lab Issue",
    submittedBy: "Sara Ahmed",
    role: "Faculty",
    department: "Computer Science",
    date: "21 Dec 2026",
    priority: "High",
    status: "Pending",
  },
];

const stats = [
  {
    title: "Total Complaints",
    value: complaints.length,
    description: "All submitted complaints",
    icon: ClipboardList,
    color: "bg-green-50 text-[#168447]",
  },
  {
    title: "Pending",
    value: complaints.filter((c) => c.status === "Pending").length,
    description: "Awaiting review",
    icon: Clock,
    color: "bg-amber-50 text-amber-600",
  },
  {
    title: "In Progress",
    value: complaints.filter((c) => c.status === "In Progress").length,
    description: "Currently being handled",
    icon: RefreshCw,
    color: "bg-blue-50 text-blue-600",
  },
  {
    title: "Resolved",
    value: complaints.filter((c) => c.status === "Resolved").length,
    description: "Successfully completed",
    icon: CheckCircle2,
    color: "bg-green-50 text-[#168447]",
  },
];

const statusStyles = {
  "In Progress": "bg-blue-50 text-blue-700",
  Pending: "bg-amber-50 text-amber-700",
  Resolved: "bg-green-50 text-[#168447]",
};

const priorityStyles = {
  High: "bg-red-50 text-red-700",
  Medium: "bg-amber-50 text-amber-700",
  Low: "bg-slate-100 text-slate-600",
};

export default function ManagementDashboard() {
  return (
<div className="flex min-h-screen flex-col bg-[#F5FAFD] md:flex-row">
        <DashboardSidebar />

      <main className="min-w-0 flex-1">
        <DashboardHeader />

        <div className="space-y-7 p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                Management Dashboard
              </h1>
              <p className="mt-2 text-slate-500">
                Monitor and manage all campus complaints.
              </p>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.title}
                  className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
                >
                  <div className="absolute left-0 top-0 h-1 w-full bg-[#22A957]" />

                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-slate-600">
                      {stat.title}
                    </p>
                    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.color}`}>
                      <Icon size={21} strokeWidth={2} />
                    </div>
                  </div>

                  <h2 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">
                    {stat.value}
                  </h2>

                  <p className="mt-2 text-xs font-medium text-slate-500">
                    {stat.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Recent Complaints */}
          <section className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Recent Complaints
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Complaints submitted by students and faculty members.
                </p>
              </div>

              <a
                href="/management/complaints"
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#168447] transition hover:bg-[#EAF7EF]"
              >
                View All
                <ArrowUpRight size={16} />
              </a>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left text-sm">
                <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Complaint ID</th>
                    <th className="px-6 py-4 font-semibold">Issue</th>
                    <th className="px-6 py-4 font-semibold">Submitted By</th>
                    <th className="px-6 py-4 font-semibold">Role</th>
                    <th className="px-6 py-4 font-semibold">Department</th>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Priority</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {complaints.map((complaint) => (
                    <tr
                      key={complaint.id}
                      className="transition-colors hover:bg-[#F8FCF9]"
                    >
                      <td className="whitespace-nowrap px-6 py-5 font-semibold text-[#168447]">
                        {complaint.id}
                      </td>

                      <td className="px-6 py-5 font-semibold text-slate-800">
                        {complaint.title}
                      </td>

                      <td className="px-6 py-5 text-slate-700">
                        {complaint.submittedBy}
                      </td>

                      <td className="px-6 py-5">
                        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          complaint.role === "Faculty"
                            ? "bg-purple-50 text-purple-700"
                            : "bg-blue-50 text-blue-700"
                        }`}>
                          {complaint.role}
                        </span>
                      </td>

                      <td className="px-6 py-5 text-slate-600">
                        {complaint.department}
                      </td>

                      <td className="whitespace-nowrap px-6 py-5 text-slate-600">
                        {complaint.date}
                      </td>

                      <td className="px-6 py-5">
                        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${priorityStyles[complaint.priority]}`}>
                          {complaint.priority}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <span className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${statusStyles[complaint.status]}`}>
                          {complaint.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
