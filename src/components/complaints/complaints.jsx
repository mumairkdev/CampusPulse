"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Eye, MessageSquareText, Plus, RefreshCw } from "lucide-react";
import { useApi } from "@/lib/api";
import { withAccount } from "@/components/layout/portal";
import DashboardStats from "@/components/layout/dashboard-stats";
import TicketDialog from "./ticket-dialog";
import Analytics from "./analytics";
import LabIssues from "./lab-issues";

const colors = {
  New: "bg-amber-50 text-amber-700",
  "Under Review": "bg-blue-50 text-blue-700",
  "In Progress": "bg-violet-50 text-violet-700",
  "Awaiting Confirmation": "bg-cyan-50 text-cyan-800",
  "Pending Approval": "bg-indigo-50 text-indigo-800",
  Reopened: "bg-rose-50 text-rose-700",
  Resolved: "bg-green-50 text-green-700",
  Withdrawn: "bg-slate-100 text-slate-700",
  Rejected: "bg-red-50 text-red-700",
};
const pageSize = 15;

export default withAccount(Complaints);

function Complaints({ user, dashboard = false }) {
  const { role } = user;
  const manager = role === "management";
  const faculty = role === "faculty";
  const [mine, setMine] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState(null);
  const params = new URLSearchParams({ limit: dashboard ? 5 : pageSize + 1, offset });
  if (search.trim()) params.set("q", search.trim());
  if (status) params.set("status", status);
  if (mine) params.set("mine", "true");
  const tickets = useApi("/complaints?" + params, 15000);
  const stats = useApi("/complaints/stats", 15000);
  const title = manager || faculty ? "All Complaints" : "My Complaints";

  function refresh() {
    tickets.refresh();
    stats.refresh();
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {dashboard ? (manager ? "Management Dashboard" : "Dashboard Overview") : title}
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {faculty ? "Track your reports and submit fixes for complaints assigned to you." :
              manager ? "Review and manage complaints assigned to your department." : "Track your complaints across departments."}
          </p>
        </div>
        {!manager && (
          <div className="flex flex-wrap gap-3">
            {!faculty && <LabIssues />}
            <Link href={`/${role}/submit`} className="portal-action">
              <Plus size={18} /> Submit New Complaint
            </Link>
          </div>
        )}
      </div>
      <DashboardStats counts={stats.data} />
      {stats.error && <p className="text-sm text-red-700" role="alert">{stats.error}</p>}
      {dashboard && manager && <Analytics />}
      <section className="portal-card">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5">
          <div className="flex items-center gap-3">
            <h3 className="text-lg font-bold text-slate-900">{dashboard ? (manager ? "Complaint Queue" : "Recent Complaints") : "Complaint Records"}</h3>
            <button onClick={refresh} aria-label="Refresh complaints" className="rounded-lg p-2 text-slate-500 hover:bg-green-50">
              <RefreshCw size={16} />
            </button>
          </div>
          {dashboard ? (
            <Link className="flex items-center gap-1 text-sm font-semibold text-[#168447]" href={`/${role}/complaints`}>
              View All <ArrowUpRight size={16} />
            </Link>
          ) : (
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              {faculty && (
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input type="checkbox" className="accent-green-700" checked={mine}
                    onChange={(event) => { setMine(event.target.checked); setOffset(0); }} />
                  My reports only
                </label>
              )}
              <input type="search" id="search" placeholder="Search complaints…" aria-label="Search complaints"
                className="portal-field sm:w-60" value={search} maxLength={150}
                onChange={(e) => { setSearch(e.target.value); setOffset(0); }} />
              <select className="portal-field sm:w-44" aria-label="Filter by status" value={status}
                onChange={(e) => { setStatus(e.target.value); setOffset(0); }}>
                <option value="">All statuses</option>
                {Object.keys(colors).map((value) => <option key={value}>{value}</option>)}
              </select>
            </div>
          )}
        </div>
        {tickets.error && <p role="alert" className="p-5 text-red-700">{tickets.error}</p>}
        {!tickets.data && !tickets.error && <p className="p-6 text-slate-500">Loading complaints…</p>}
        {tickets.data?.length === 0 && (
          <p className="p-8 text-center text-sm text-slate-500">
            {search || status || offset || mine ? "No matching complaints." : manager ? "No complaints assigned yet." :
              faculty ? "Your reports and assigned complaints will appear here." : "You have not submitted a complaint yet."}
          </p>
        )}
        {tickets.data?.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="hidden bg-slate-50 text-xs uppercase tracking-wide text-slate-500 lg:table-header-group">
                <tr>{["Complaint", manager || faculty ? "Reporter" : "Manager", "Location", "Date", "Priority", "Status", "Action"].map((label) => (
                  <th key={label} className="px-4 py-4 font-semibold">{label}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tickets.data.slice(0, pageSize).map((ticket) => (
                  <tr key={ticket.id} className="grid grid-cols-2 items-center gap-3 p-4 text-slate-600 hover:bg-slate-50 lg:table-row lg:[&>td]:p-4">
                    <td className="col-span-2">
                      <button onClick={() => setSelected(ticket.id)} className="text-left font-semibold break-all text-slate-900 hover:text-green-700">{ticket.title}</button>
                      <p className="mt-1 text-xs text-slate-500">{ticket.public_number} · {ticket.category}</p>
                      {ticket.faculty_name && <p className="mt-1 text-xs text-slate-500">Assigned to {ticket.faculty_name}</p>}
                      {ticket.support_count > 0 && <p className="mt-1 text-xs font-semibold text-green-800">{ticket.support_count} {ticket.support_count === 1 ? "student" : "students"} also affected</p>}
                      {ticket.due_date && <p className="mt-1 text-xs text-slate-600">Due {ticket.due_date}</p>}
                      {ticket.extension_pending && <p className="mt-1 text-xs font-semibold text-amber-800">Extension requested</p>}
                    </td>
                    <td>{manager || faculty ? ticket.reporter_name : ticket.manager_name}</td>
                    <td>{ticket.room || "Not specified"}<p className="text-xs text-slate-500">{ticket.department}</p></td>
                    <td className="whitespace-nowrap">{new Date(ticket.created_at).toLocaleDateString()}</td>
                    <td>{ticket.priority || "Not set"}</td>
                    <td><span className={`inline-block rounded-xl px-3 py-1.5 text-xs font-semibold ${colors[ticket.status]}`}>{ticket.status}</span></td>
                    <td><button onClick={() => setSelected(ticket.id)} className="inline-flex items-center gap-2 py-2 font-semibold text-[#168447]">
                      <Eye size={16} /> {actionLabel(ticket, user)}
                    </button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!dashboard && (offset > 0 || tickets.data?.length > pageSize) && (
          <div className="flex justify-between border-t border-slate-100 p-4 text-sm font-semibold text-green-700">
            <button disabled={!offset} className="disabled:opacity-40" onClick={() => setOffset(offset - pageSize)}>Previous</button>
            <span>Page {offset / pageSize + 1}</span>
            <button disabled={!(tickets.data?.length > pageSize)} className="disabled:opacity-40" onClick={() => setOffset(offset + pageSize)}>Next</button>
          </div>
        )}
      </section>
      {dashboard && role !== "student" && (
        <Link href={`/${role}/messages`} className="portal-card flex items-center gap-4 p-6 text-[#168447]">
          <MessageSquareText size={24} />
          <span className="flex-1 font-semibold">{manager ? "Faculty Communication" : "Communication with Management"}</span>
          <ArrowUpRight size={18} />
        </Link>
      )}
      {selected && <TicketDialog id={selected} user={user} close={() => setSelected(null)} />}
    </>
  );
}

function actionLabel(ticket, user) {
  if (user.role === "management" && ticket.extension_pending) return "Review extension";
  if (ticket.status === "Rejected") return "View reason";
  if (user.role === "student" && ticket.status === "New" && ticket.reporter_id === user.id) return "View & edit";
  if (user.role === "management" && ["New", "Under Review"].includes(ticket.status)) return "Review";
  if (user.role === "management" && ticket.status === "Pending Approval") return "Review & approve";
  if (ticket.status === "Awaiting Confirmation" && ticket.reporter_id === user.id) return "Review fix";
  if (ticket.status === "In Progress" && ticket.assigned_faculty_id === user.id) return "View & resolve";
  if (user.role === "management" && (ticket.status === "Reopened"
    || (ticket.status === "In Progress" && !ticket.assigned_faculty_id))) return "Assign";
  return "View";
}
