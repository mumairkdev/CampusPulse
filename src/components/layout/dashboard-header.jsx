"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, Search, ChevronDown } from "lucide-react";
import { api, useApi } from "@/lib/api";
import Dialog from "@/components/dialog";
import TicketDialog from "@/components/complaints/ticket-dialog";
import { workEventLabel } from "@/lib/event-label";

function updateLabel(item) {
  const work = workEventLabel(item);
  if (work) return work;
  if (item.new_status === "New" && item.previous_status === "New") return "Complaint edited by student";
  if (item.new_status === "Withdrawn") return "Withdrawn by student";
  if (item.new_status === "Rejected") return "Rejected by management";
  if (item.new_status === "In Progress" && item.faculty_name) return "Assigned to " + item.faculty_name;
  if (item.new_status === "Pending Approval") return "Fix confirmed · Pending management approval";
  if (item.new_status === "Resolved" && item.previous_status === "Pending Approval") return "Approved and closed by management";
  return item.new_status;
}

function Activity({ notices, openPanel }) {
  const [failure, setFailure] = useState("");
  const { data, error, refresh } = notices;
  if (!data) return <p>{error || "Loading updates..."}</p>;

  async function markRead() {
    try {
      await api("/notifications/read", { method: "PATCH", body: { through: data.items[0].id } });
      refresh();
    } catch (error) {
      setFailure(error.message);
    }
  }

  if (!data.items.length) return <p>No complaint updates yet.</p>;
  return (
    <div>
      {data.unread > 0 && (
        <button onClick={markRead} className="mb-3 text-sm font-semibold text-green-700">
          Mark all as read ({data.unread})
        </button>
      )}
      {failure && <p role="alert" className="text-sm text-red-700">{failure}</p>}
      {data.items.map((item) => (
        <button key={item.id} onClick={() => openPanel({ ticketId: item.complaint_id })}
          className={"block w-full border-t border-slate-100 p-3 text-left text-sm hover:bg-slate-50 " + (item.unread ? "bg-green-50" : "")}>
          <span className="block font-semibold">
            {item.unread && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-red-500" aria-label="Unread" />}
            {item.public_number} &middot; {updateLabel(item)}
          </span>
          <span className="block break-words">{item.title}</span>
          {item.rejection_reason && <span className="mt-1 block whitespace-pre-wrap break-words text-red-800">{item.rejection_reason}</span>}
          {item.return_reason && <span className="mt-1 block whitespace-pre-wrap break-words text-indigo-800">{item.return_reason}</span>}
          <time className="text-xs text-slate-500">{new Date(item.changed_at).toLocaleString()}</time>
        </button>
      ))}
    </div>
  );
}

function Settings({ user }) {
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setNotice("");
    try {
      await api("/me/password", { method: "PATCH", body: Object.fromEntries(new FormData(form)) });
      form.reset();
      setNotice("Password updated. Other sessions have been signed out.");
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="space-y-4 text-sm" onSubmit={save}>
      <p>{user.full_name} · {user.email}</p>
      <label className="block">Current password
        <input name="current_password" autoComplete="current-password" type="password" required maxLength={512} className="portal-field" />
      </label>
      <label className="block">New password (at least 12 characters)
        <input name="new_password" autoComplete="new-password" type="password" required minLength={12} maxLength={512} className="portal-field" />
      </label>
      <button className="portal-action" disabled={busy}>Update password</button>
      <p role="status">{notice}</p>
    </form>
  );
}

export default function DashboardHeader({ user, panel, openPanel }) {
  const notices = useApi("/notifications", 10000);
  const manager = user.role === "management";
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-5 sm:px-8">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Hi, {user.full_name}!</h1>
        <p className="mt-1 text-sm text-slate-500">Welcome back to CampusPulse</p>
      </div>
      <div className="flex items-center gap-3">
        <Link className="rounded-xl border border-slate-200 p-2.5 text-slate-600" aria-label="Search complaints" href={`/${user.role}/complaints#search`}><Search size={19} /></Link>
        <button className="relative rounded-xl border border-slate-200 p-2.5 text-slate-600"
          aria-label={`Complaint updates, ${notices.data?.unread || 0} unread`} onClick={() => openPanel("Complaint updates")}>
          <Bell size={19} />
          {notices.data?.unread > 0 && <span className="absolute -right-2 -top-2 min-w-5 rounded-full bg-red-600 px-1 text-xs font-semibold leading-5 text-white">
            {notices.data.unread}
          </span>}
        </button>
        <button onClick={() => openPanel("Settings")} className="flex items-center gap-3 rounded-full border border-slate-200 py-2 pl-2 pr-3 text-left">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#086B91] text-sm font-semibold text-white">
            {user.full_name.split(" ").map((word) => word[0]).join("").slice(0, 2).toUpperCase()}
          </span>
          <span className="text-sm font-semibold capitalize text-slate-800">{user.role}</span>
          <ChevronDown size={16} />
        </button>
      </div>
      {panel?.ticketId && <TicketDialog id={panel.ticketId} user={user} close={() => openPanel("Complaint updates")} />}
      {typeof panel === "string" && panel && (
        <Dialog title={panel} close={() => openPanel("")}>
          {panel === "Settings" && <Settings user={user} />}
          {panel === "Complaint updates" && <Activity notices={notices} openPanel={openPanel} />}
          {panel === "Help" && (
            <div className="space-y-4 text-sm leading-6">
              <p>{manager ? "In All Complaints, open a new ticket, choose a priority and start review. Then assign a faculty member. You can change the priority during review, active work or after reopening." : "Select Submit Complaint, choose a department, location and category, and describe the issue. The department manager sets the priority during review."}</p>
              {user.role === "student" && <p>Choose Open issues to support a report with “I have this issue too”. You can undo your support. To edit or withdraw your own report, open it in My Complaints while it is New.</p>}
              {!manager && <p>Attach up to three photos per report. Uncheck the title sharing option if the title contains personal information.</p>}
              {manager && <p>To reject a New complaint or one Under Review, select Reject complaint and enter a reason. The reporter will receive it.</p>}
              <p>Search by complaint number and open the complaint to see its history and any rejection reason.</p>
              {user.role === "faculty" && <p>Open an assigned In Progress ticket to request a deadline extension with a date and a reason. When the work is done, attach an optional photo and select Issue resolved. The reporter can see the photo.</p>}
              {manager ? (
                <p>You can set a deadline when assigning faculty. Choose Review extension to approve or decline a request. For Pending Approval, choose Review &amp; approve to close the complaint or return the fix to faculty with a comment.</p>
              ) : (
                <p>For your reports, confirm the fix or reopen the complaint. You can rate the service after the department manager approves the fix.</p>
              )}
              {user.role !== "student" && <p>Use Messages to contact {manager ? "faculty members about their reports" : "the department manager"}.</p>}
            </div>
          )}
        </Dialog>
      )}
    </header>
  );
}
