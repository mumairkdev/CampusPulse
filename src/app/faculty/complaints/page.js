
"use client";

import { useState } from "react";
import Link from "next/link";
import DashboardSidebar from "@/components/layout/dashboard-sidebar";
import DashboardHeader from "@/components/layout/dashboard-header";
import { Search, Plus, ArrowUpRight } from "lucide-react";

const complaints = [
  {
    id: "FC-001",
    title: "Projector Not Working",
    department: "Computer Science",
    date: "24 Dec 2026",
    status: "In Progress",
    priority: "High",
  },
  {
    id: "FC-002",
    title: "Air Conditioning Issue",
    department: "Computer Science",
    date: "23 Dec 2026",
    status: "Pending",
    priority: "Medium",
  },
  {
    id: "FC-003",
    title: "Classroom Chair Broken",
    department: "Administration",
    date: "21 Dec 2026",
    status: "Resolved",
    priority: "Low",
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

export default function FacultyComplaintsPage() {
  const [search, setSearch] = useState("");

  const filteredComplaints = complaints.filter((complaint) =>
    `${complaint.id} ${complaint.title} ${complaint.department}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const total = complaints.length;
  const pending = complaints.filter(
    (complaint) => complaint.status === "Pending"
  ).length;
  const resolved = complaints.filter(
    (complaint) => complaint.status === "Resolved"
  ).length;

  return (
<div className="flex min-h-screen flex-col bg-[#F5FAFD] md:flex-row">
        <DashboardSidebar />

      <main className="min-w-0 flex-1">
        <DashboardHeader />

        <div className="space-y-7 p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                My Complaints
              </h1>
              <p className="mt-2 text-slate-500">
                View and track the complaints you have submitted.
              </p>
            </div>

            <Link
              href="/faculty/submit"
              className="flex items-center gap-2 rounded-xl bg-[#22A957] px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-green-200 transition-all hover:bg-[#168447]"
            >
              <Plus size={18} />
              Submit New Complaint
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold text-slate-500">
                Total Complaints
              </p>
              <h2 className="mt-3 text-3xl font-bold text-slate-900">
                {String(total).padStart(2, "0")}
              </h2>
            </div>

            <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold text-slate-500">
                Pending
              </p>
              <h2 className="mt-3 text-3xl font-bold text-amber-600">
                {String(pending).padStart(2, "0")}
              </h2>
            </div>

            <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm">
              <p className="text-sm font-semibold text-slate-500">
                Resolved
              </p>
              <h2 className="mt-3 text-3xl font-bold text-[#168447]">
                {String(resolved).padStart(2, "0")}
              </h2>
            </div>
          </div>

          <section className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  All Complaints
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  A record of your submitted complaints.
                </p>
              </div>

              <div className="relative w-full sm:w-80">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  placeholder="Search complaints..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition focus:border-[#22A957] focus:ring-2 focus:ring-green-100"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Complaint ID</th>
                    <th className="px-6 py-4 font-semibold">Issue</th>
                    <th className="px-6 py-4 font-semibold">Department</th>
                    <th className="px-6 py-4 font-semibold">Date</th>
                    <th className="px-6 py-4 font-semibold">Priority</th>
                    <th className="px-6 py-4 font-semibold">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredComplaints.map((complaint) => (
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

                      <td className="px-6 py-5 text-slate-600">
                        {complaint.department}
                      </td>

                      <td className="whitespace-nowrap px-6 py-5 text-slate-600">
                        {complaint.date}
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${priorityStyles[complaint.priority]}`}
                        >
                          {complaint.priority}
                        </span>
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

                  {filteredComplaints.length === 0 && (
                    <tr>
                      <td
                        colSpan="6"
                        className="px-6 py-12 text-center text-slate-500"
                      >
                        No complaints found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
