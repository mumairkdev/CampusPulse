
"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Search, Eye } from "lucide-react";

import DashboardSidebar from "@/components/layout/dashboard-sidebar";
import DashboardHeader from "@/components/layout/dashboard-header";

const complaints = [
  {
    id: "CP-001",
    title: "Projector Not Working",
    department: "Computer Science",
    date: "24 Dec 2026",
    priority: "High",
    status: "In Progress",
  },
  {
    id: "CP-002",
    title: "Broken Classroom Chair",
    department: "Management Sciences",
    date: "23 Dec 2026",
    priority: "Medium",
    status: "Submitted",
  },
  {
    id: "CP-003",
    title: "AC Not Cooling",
    department: "Computer Science",
    date: "22 Dec 2026",
    priority: "Urgent",
    status: "Resolved",
  },
  {
    id: "CP-004",
    title: "Computer Lab Issue",
    department: "Computer Science",
    date: "21 Dec 2026",
    priority: "Low",
    status: "Under Review",
  },
];

function getStatusStyle(status) {
  const styles = {
    Submitted: "bg-blue-50 text-blue-700 ring-1 ring-blue-100",
    "Under Review": "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
    Assigned: "bg-purple-50 text-purple-700 ring-1 ring-purple-100",
    "In Progress": "bg-cyan-50 text-cyan-700 ring-1 ring-cyan-100",
    Resolved: "bg-green-50 text-[#168447] ring-1 ring-green-100",
    Rejected: "bg-red-50 text-red-700 ring-1 ring-red-100",
  };

  return styles[status] || "bg-slate-100 text-slate-700";
}

function getPriorityStyle(priority) {
  const styles = {
    Low: "bg-slate-100 text-slate-600",
    Medium: "bg-blue-50 text-blue-700",
    High: "bg-orange-50 text-orange-700",
    Urgent: "bg-red-50 text-red-700",
  };

  return styles[priority] || "bg-slate-100 text-slate-700";
}

export default function MyComplaintsPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredComplaints = complaints.filter(
    (complaint) =>
      complaint.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      complaint.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
<div className="flex min-h-screen flex-col bg-[#F5FAFD] md:flex-row">
        <DashboardSidebar />

      <main className="min-w-0 flex-1">
        <DashboardHeader />

        <div className="px-4 py-8 sm:px-8">
          <div className="mx-auto max-w-7xl">

            {/* Page Heading */}
            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  My Complaints
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  Track and manage your submitted campus complaints.
                </p>
              </div>

              <Link
                href="/student/submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#22A957] px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-green-200 transition hover:bg-[#168447] hover:shadow-md"
              >
                <Plus size={18} />
                New Complaint
              </Link>
            </div>

            {/* Summary Cards */}
            <div className="mb-6 grid gap-5 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
                <p className="text-sm font-medium text-slate-500">
                  Total Complaints
                </p>
                <h2 className="mt-3 text-2xl font-bold text-slate-900">
                  04
                </h2>
              </div>

              <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
                <p className="text-sm font-medium text-slate-500">
                  Pending Complaints
                </p>
                <h2 className="mt-3 text-2xl font-bold text-amber-600">
                  02
                </h2>
              </div>

              <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
                <p className="text-sm font-medium text-slate-500">
                  Resolved Complaints
                </p>
                <h2 className="mt-3 text-2xl font-bold text-[#168447]">
                  01
                </h2>
              </div>
            </div>

            {/* Complaints Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
              <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-bold text-slate-900">
                    All Complaints
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    View the status of your submitted complaints.
                  </p>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 transition focus-within:border-[#22A957] focus-within:ring-2 focus-within:ring-[#22A957]/10">
                  <Search size={17} className="shrink-0 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search complaints..."
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    className="w-full bg-transparent text-sm outline-none sm:w-52"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left text-sm">
                  <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4 font-semibold">Complaint</th>
                      <th className="px-5 py-4 font-semibold">Department</th>
                      <th className="px-5 py-4 font-semibold">Date</th>
                      <th className="px-5 py-4 font-semibold">Priority</th>
                      <th className="px-5 py-4 font-semibold">Status</th>
                      <th className="px-5 py-4 font-semibold">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredComplaints.map((complaint) => (
                      <tr
                        key={complaint.id}
                        className="transition-colors hover:bg-[#F8FCF9]"
                      >
                        <td className="px-5 py-5">
                          <p className="font-semibold text-slate-800">
                            {complaint.title}
                          </p>
                          <p className="mt-1 text-xs font-medium text-slate-400">
                            {complaint.id}
                          </p>
                        </td>

                        <td className="px-5 py-5 text-slate-600">
                          {complaint.department}
                        </td>

                        <td className="whitespace-nowrap px-5 py-5 text-slate-600">
                          {complaint.date}
                        </td>

                        <td className="px-5 py-5">
                          <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${getPriorityStyle(complaint.priority)}`}>
                            {complaint.priority}
                          </span>
                        </td>

                        <td className="px-5 py-5">
                          <span className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(complaint.status)}`}>
                            {complaint.status}
                          </span>
                        </td>

                        <td className="px-5 py-5">
                          <button
                            type="button"
                            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold text-[#168447] transition hover:bg-[#EAF7EF]"
                          >
                            <Eye size={16} />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}

                    {filteredComplaints.length === 0 && (
                      <tr>
                        <td
                          colSpan="6"
                          className="px-5 py-10 text-center text-sm text-slate-500"
                        >
                          No complaints found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <p className="mt-4 text-center text-xs text-slate-400">
              Showing {filteredComplaints.length} of 4 demo complaints.
            </p>

          </div>
        </div>
      </main>
    </div>
  );
}
