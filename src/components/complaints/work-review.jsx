"use client";

import { useState } from "react";

export function campusDate(after) {
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Karachi" }).format(new Date());
  if (after === undefined) return today;
  const start = after && after > today ? after : today;
  const date = new Date(start + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

export function Extension({ ticket, manager, send }) {
  const [reason, setReason] = useState("");
  const latest = ticket.history.at(-1);
  if (ticket.extension_pending) {
    return (
      <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
        <h3 className="font-semibold">Extension requested until {latest.event_date}</h3>
        <p className="whitespace-pre-wrap">{latest.note}</p>
        {manager ? (
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className="portal-action" onClick={() => send("extension", { approve: true })}>Approve extension</button>
            <button type="button" className="font-semibold text-red-800" onClick={() => send("extension", { approve: false })}>Decline extension</button>
          </div>
        ) : <p>Waiting for management. Submitting the fix will end this request.</p>}
      </section>
    );
  }
  if (manager) return null;
  return (
    <details className="rounded-xl border border-slate-200 p-4">
      <summary className="cursor-pointer font-semibold text-green-800">Request deadline extension</summary>
      <form className="mt-3 space-y-3" onSubmit={(event) => {
        event.preventDefault();
        const requested_date = new FormData(event.currentTarget).get("requested_date");
        send("extension", { requested_date, reason: reason.trim() }, "POST");
      }}>
        <label className="block font-semibold">Requested completion date *
          <input type="date" name="requested_date" required min={campusDate(ticket.due_date)} className="portal-field" />
        </label>
        <label className="block font-semibold">Reason for management *
          <textarea required rows={3} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)}
            className="portal-field" placeholder="What is delaying the repair?" />
        </label>
        <p className="text-xs text-slate-600">Management must approve the date. The reporter won’t see your reason.</p>
        <button className="portal-action" disabled={!reason.trim()}>Send request</button>
      </form>
    </details>
  );
}

export function ReturnFix({ ticket, send }) {
  const [note, setNote] = useState("");
  return (
    <details className="rounded-xl border border-indigo-200 bg-white p-3">
      <summary className="cursor-pointer font-semibold text-indigo-900">Return to faculty</summary>
      <form className="mt-3 space-y-3" onSubmit={(event) => {
        event.preventDefault();
        send("return", { note: note.trim() });
      }}>
        <label className="block font-semibold">What still needs work? *
          <textarea required maxLength={1000} rows={3} className="portal-field" value={note}
            onChange={(event) => setNote(event.target.value)} placeholder="Explain what needs to be corrected." />
        </label>
        <p className="text-xs text-slate-600">{ticket.faculty_name} and the reporter will see your comment. The reporter must confirm the next fix.</p>
        <button disabled={!note.trim()} className="rounded-xl bg-indigo-700 px-4 py-3 font-semibold text-white disabled:opacity-50">Send back for more work</button>
      </form>
    </details>
  );
}
