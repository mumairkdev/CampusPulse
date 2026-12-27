
"use client";

import { useState } from "react";
import DashboardSidebar from "@/components/layout/dashboard-sidebar";
import DashboardHeader from "@/components/layout/dashboard-header";
import { Search, ClipboardList } from "lucide-react";

const initialComplaints = [
  {
    id: "CP-001",
    title: "Projector Not Working",
    submittedBy: "Ali Ahmed",
    role: "Student",
    department: "Computer Science",
    location: "Block A - Room 204",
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
    location: "Block B - Room 105",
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
    location: "Block C - Room 302",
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
    location: "Block A - Lab 02",
    date: "21 Dec 2026",
    priority: "High",
    status: "Pending",
  },
];

const statusStyles = {
  Pending: "bg-amber-50 text-amber-700",
  "Under Review": "bg-blue-50 text-blue-700",
  Assigned: "bg-purple-50 text-purple-700",
  "In Progress": "bg-orange-50 text-orange-700",
  Resolved: "bg-green-50 text-green-700",
  Rejected: "bg-red-50 text-red-700",
};

const priorityStyles = {
  High: "bg-red-50 text-red-700",
  Medium: "bg-amber-50 text-amber-700",
  Low: "bg-slate-100 text-slate-600",
};

export default function AllComplaintsPage() {
  const [complaints, setComplaints] = useState(initialComplaints);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  function handleStatusChange(id, newStatus) {
    setComplaints((previous) =>
      previous.map((complaint) =>
        complaint.id === id
          ? { ...complaint, status: newStatus }
          : complaint
      )
    );
  }

  const filteredComplaints = complaints.filter((complaint) => {
    const matchesSearch =
      `${complaint.id} ${complaint.title} ${complaint.submittedBy} ${complaint.department} ${complaint.location}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "All" || complaint.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

 return (
  <div className="min-h-screen bg-[#F5FAFD] md:grid md:grid-cols-[256px_minmax(0,1fr)]">
    <DashboardSidebar />

    <div className="min-w-0">
      <DashboardHeader />
      
        <main className="p-5 md:p-8">
          <div className="mb-7">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span>Management</span>
              <span>/</span>
              <span className="font-medium text-[#168447]">
                All Complaints
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold text-slate-800">
              All Complaints
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              View and manage complaints submitted by students and faculty.
            </p>
          </div>

          <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Total Complaints</p>
              <h2 className="mt-2 text-2xl font-bold text-slate-800">
                {complaints.length}
              </h2>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Pending Complaints</p>
              <h2 className="mt-2 text-2xl font-bold text-amber-600">
                {complaints.filter((c) => c.status === "Pending").length}
              </h2>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Resolved Complaints</p>
              <h2 className="mt-2 text-2xl font-bold text-green-600">
                {complaints.filter((c) => c.status === "Resolved").length}
              </h2>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 p-5 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="font-semibold text-slate-800">
                  Complaint Records
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {filteredComplaints.length} complaints found
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative">
                  <Search
                    size={18}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    placeholder="Search complaints..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-[#22A957] focus:ring-2 focus:ring-green-100 sm:w-64"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-[#22A957]"
                >
                  <option value="All">All Statuses</option>
                  <option value="Pending">Pending</option>
                  <option value="Under Review">Under Review</option>
                  <option value="Assigned">Assigned</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left">
                <thead className="bg-[#F8FAFC]">
                  <tr className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <th className="px-5 py-4">Complaint</th>
                    <th className="px-5 py-4">Submitted By</th>
                    <th className="px-5 py-4">Role</th>
                    <th className="px-5 py-4">Department</th>
                    <th className="px-5 py-4">Location</th>
                    <th className="px-5 py-4">Priority</th>
                    <th className="px-5 py-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredComplaints.map((complaint) => (
                    <tr
                      key={complaint.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <p className="text-sm font-semibold text-slate-800">
                          {complaint.title}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {complaint.id} · {complaint.date}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm font-medium text-slate-700">
                        {complaint.submittedBy}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${
                            complaint.role === "Student"
                              ? "bg-blue-50 text-blue-700"
                              : "bg-purple-50 text-purple-700"
                          }`}
                        >
                          {complaint.role}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {complaint.department}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {complaint.location}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-medium ${priorityStyles[complaint.priority]}`}
                        >
                          {complaint.priority}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <select
                          value={complaint.status}
                          onChange={(e) =>
                            handleStatusChange(complaint.id, e.target.value)
                          }
                          className={`rounded-lg border border-transparent px-2.5 py-2 text-xs font-semibold outline-none focus:border-green-400 ${statusStyles[complaint.status]}`}
                        >
                          <option>Pending</option>
                          <option>Under Review</option>
                          <option>Assigned</option>
                          <option>In Progress</option>
                          <option>Resolved</option>
                          <option>Rejected</option>
                        </select>
                      </td>
                    </tr>
                  ))}

                  {filteredComplaints.length === 0 && (
                    <tr>
                      <td colSpan="7" className="px-5 py-14 text-center">
                        <ClipboardList
                          size={32}
                          className="mx-auto text-slate-300"
                        />
                        <p className="mt-3 font-medium text-slate-600">
                          No complaints found
                        </p>
                        <p className="mt-1 text-sm text-slate-400">
                          Try changing your search or status filter.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
