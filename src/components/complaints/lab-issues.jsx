"use client";

import { useState } from "react";
import { Check, Users } from "lucide-react";
import Dialog from "@/components/dialog";
import { api, useApi } from "@/lib/api";

const pageSize = 6;

function IssueList({ close }) {
  const [room, setRoom] = useState("");
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const departments = useApi("/departments");
  const params = new URLSearchParams({ room, offset, limit: pageSize + 1 });
  const issues = useApi("/lab-issues?" + params, 15000);

  async function toggle(issue) {
    if (busy) return;
    setBusy(issue.id);
    setError("");
    try {
      const result = await api("/lab-issues/" + issue.id + "/support", {
        method: "PATCH", body: { supported: !issue.supported },
      });
      issues.update(issues.data.map((row) => row.id === issue.id ? { ...row, ...result } : row));
      window.dispatchEvent(new Event("complaints-changed"));
    } catch (error) {
      setError(error.message);
      issues.refresh();
    } finally {
      setBusy(null);
    }
  }

  return (
    <Dialog title="Open issues" close={close}>
      <div className="space-y-4 text-sm">
        <p className="leading-6 text-slate-600">See an issue you also have? Support it here so management can see how many students are affected. Your own reports are in My Complaints.</p>
        <select aria-label="Filter by room or area" className="portal-field" value={room} disabled={!!busy}
          onChange={(event) => { setRoom(event.target.value); setOffset(0); setError(""); }}>
          <option value="">All locations</option>
          {Object.entries(departments.data || {}).map(([name, rooms]) => (
            <optgroup key={name} label={name}>
              {rooms.map((location) => <option key={location}>{location}</option>)}
            </optgroup>
          ))}
        </select>
        {(error || issues.error) && <p role="alert" className="text-red-700">{error || issues.error} <button onClick={issues.refresh}>Refresh</button></p>}
        {!issues.data && !issues.error && <p>Loading issues…</p>}
        {issues.data?.length === 0 && <p className="rounded-xl bg-slate-50 p-5 text-center text-slate-600">No open issues to support here.</p>}
        {issues.data?.slice(0, pageSize).map((issue) => (
          <article key={issue.id} className="space-y-2 rounded-xl border border-slate-200 p-4">
            <p className="text-xs text-slate-500">{issue.public_number} · {issue.department} · {issue.room} · {issue.status}</p>
            <h3 className="break-words font-semibold">{issue.title || issue.category}</h3>
            {issue.title && <p className="text-xs text-slate-600">{issue.category}</p>}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span aria-live="polite" className="text-xs text-slate-600">{issue.support_count} supporting</span>
              <button disabled={!!busy} aria-pressed={issue.supported} onClick={() => toggle(issue)}
                className={"inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold " +
                  (issue.supported ? "bg-green-50 text-green-800" : "bg-green-700 text-white hover:bg-green-800")}>
                {issue.supported && <Check size={16} />}
                {busy === issue.id ? "Saving…" : issue.supported ? "Supported · Undo" : "I have this issue too"}
              </button>
            </div>
          </article>
        ))}
        {(offset > 0 || issues.data?.length > pageSize) && (
          <div className="flex justify-between font-semibold text-green-700">
            <button disabled={!!busy || !offset} onClick={() => setOffset(offset - pageSize)}>Previous</button>
            <button disabled={!!busy || !(issues.data?.length > pageSize)} onClick={() => setOffset(offset + pageSize)}>Next</button>
          </div>
        )}
      </div>
    </Dialog>
  );
}

export default function LabIssues() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-semibold text-green-800 hover:bg-green-100">
        <Users size={17} /> Open issues
      </button>
      {open && <IssueList close={() => setOpen(false)} />}
    </>
  );
}
