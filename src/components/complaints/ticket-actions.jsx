"use client";

import { useState } from "react";
import { CircleCheck, Star } from "lucide-react";
import { api, readImage, useApi } from "@/lib/api";
import ImagePicker from "@/components/image-picker";
import { campusDate, Extension, ReturnFix } from "./work-review";

function PriorityForm({ ticket, onSave }) {
  const [priority, setPriority] = useState(ticket.priority || "");
  const reviewing = ticket.status === "New";
  return (
    <form className="space-y-3 border-b border-slate-100 pb-4" onSubmit={(event) => {
      event.preventDefault();
      onSave(priority);
    }}>
      <label className="block font-semibold">Priority *
        <select required className="portal-field" value={priority}
          onChange={(event) => setPriority(event.target.value)}>
          <option value="" disabled>Select priority</option>
          <option>Low</option>
          <option>Medium</option>
          <option>High</option>
          <option>Urgent</option>
        </select>
      </label>
      <button type="submit" className="portal-action" disabled={!priority || priority === ticket.priority}>
        {reviewing ? "Set priority and start review" : "Save priority"}
      </button>
    </form>
  );
}

function Assignment({ ticket, change }) {
  const { data, error, refresh } = useApi("/faculty", 30000);
  const [choice, setChoice] = useState("");
  if (error) return <p role="alert">{error} <button type="button" onClick={refresh}>Retry</button></p>;
  if (!data) return <p>Loading faculty…</p>;
  const options = data.filter((item) => item.id !== ticket.reporter_id);
  const suggested = options.find((item) => item.department === ticket.department && item.room && item.room === ticket.room);
  const current = options.find((item) => item.id === ticket.assigned_faculty_id);
  const selected = Number(choice || current?.id || suggested?.id || 0);
  const reassign = current && ticket.status === "In Progress";
  return (
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      const due_date = new FormData(event.currentTarget).get("due_date") || null;
      change("In Progress", { assigned_faculty_id: selected, due_date });
    }}>
      <label className="block font-semibold">Assign faculty member
        <select className="portal-field" required value={selected || ""} onChange={(event) => setChoice(event.target.value)}>
          <option value="" disabled>Choose a faculty member</option>
          {options.map((person) => (
            <option key={person.id} value={person.id}>
              {person.full_name} · {person.active_count} active{person.id === suggested?.id ? " (suggested)" : ""} · {person.email}
            </option>
          ))}
        </select>
      </label>
      <p className="text-xs text-slate-600">{options.length ? "Active counts include assigned complaints marked In Progress or Reopened. Only the assignee can submit a fix." : "No other active faculty member is available."}</p>
      <label className="block font-semibold">Deadline (optional)
        <input type="date" name="due_date" min={campusDate()} className="portal-field" />
      </label>
      {ticket.due_date && <p className="text-xs text-slate-600">Leave blank to keep {ticket.due_date}.</p>}
      {ticket.extension_pending && <p className="text-xs text-amber-800">Reassigning ends the current extension request.</p>}
      <button className="portal-action" disabled={!selected || (reassign && current.id === selected)}>
        {reassign ? "Reassign issue" : "Assign and start work"}
      </button>
    </form>
  );
}

function Rating({ save }) {
  const [rating, setRating] = useState(0);
  return (
    <form className="space-y-3" onSubmit={(event) => {
      event.preventDefault();
      save({ rating, comment: new FormData(event.currentTarget).get("comment").trim() || null });
    }}>
      <h3 className="font-semibold">How was the service?</h3>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button type="button" key={value} onClick={() => setRating(value)} className="p-1"
            aria-label={value + (value === 1 ? " star" : " stars")} aria-pressed={value === rating}>
            <Star size={26} className={value <= rating ? "fill-amber-400 text-amber-500" : "text-slate-300"} />
          </button>
        ))}
        {rating > 0 && <span className="ml-2">{rating}/5</span>}
      </div>
      <label className="block">Comment (optional)
        <textarea name="comment" rows={3} maxLength={1000} className="portal-field" />
      </label>
      <button className="portal-action" disabled={!rating}>Submit feedback</button>
    </form>
  );
}

function RejectComplaint({ change }) {
  const [reason, setReason] = useState("");
  return (
    <details className="rounded-xl border border-red-100 p-4">
      <summary className="cursor-pointer font-semibold text-red-700">Reject complaint</summary>
      <form className="mt-3 space-y-3" onSubmit={(event) => {
        event.preventDefault();
        if (reason.trim()) change("Rejected", { note: reason.trim() });
      }}>
        <label className="block font-semibold">Reason for rejection *
          <textarea className="portal-field" required rows={3} maxLength={1000}
            value={reason} onChange={(event) => setReason(event.target.value)}
            placeholder="e.g. This issue was already reported. Include the original complaint number if available." />
        </label>
        <p className="text-xs text-slate-600">This closes the complaint and sends your reason to the reporter.</p>
        <button type="submit" disabled={!reason.trim()} className="rounded-xl bg-red-700 px-4 py-3 font-semibold text-white disabled:opacity-50">
          Reject and notify reporter
        </button>
      </form>
    </details>
  );
}

export default function TicketActions({ ticket, user, update, refresh, onEdit }) {
  const [saving, setSaving] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const [error, setError] = useState("");
  const path = "/complaints/" + ticket.id;
  const reporter = user.id === ticket.reporter_id;
  const manager = user.role === "management";
  const assigned = user.role === "faculty" && user.id === ticket.assigned_faculty_id;

  async function save(operation) {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const result = await operation();
      update(result);
      window.dispatchEvent(new Event("complaints-changed"));
    } catch (error) {
      setError(error.message);
      refresh();
    } finally {
      setSaving(false);
    }
  }

  function change(status, options = {}, file = null) {
    return save(async () => {
      const body = { status, expected_event_id: ticket.history.at(-1)?.id, ...options };
      if (file?.size) body.resolution_image_data = await readImage(file);
      return api(path + "/status", { method: "PATCH", body });
    });
  }

  function send(action, fields, method = "PATCH") {
    return save(() => api(path + "/" + action, {
      method, body: { ...fields, expected_event_id: ticket.history.at(-1).id },
    }));
  }

  function rate(body) {
    return save(async () => {
      const feedback = await api(path + "/feedback", { method: "POST", body });
      return { ...ticket, feedback };
    });
  }

  const work = ["Under Review", "In Progress", "Reopened"].includes(ticket.status);
  return (
    <fieldset disabled={saving} className="min-w-0 space-y-4">
      {onEdit && (withdrawing ? (
        <div className="space-y-3 rounded-xl bg-red-50 p-4">
          <p>Withdraw this complaint? It will stay in your history and cannot be reopened.</p>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className="rounded-xl bg-red-700 px-4 py-3 font-semibold text-white"
              onClick={() => change("Withdrawn")}>Confirm withdrawal</button>
            <button type="button" className="font-semibold text-slate-700" onClick={() => setWithdrawing(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-slate-600">You can edit or withdraw this complaint until management starts review.</p>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className="portal-action" onClick={onEdit}>Edit complaint</button>
            <button type="button" className="py-2 font-semibold text-red-700" onClick={() => setWithdrawing(true)}>Withdraw complaint</button>
          </div>
        </div>
      ))}
      {ticket.status === "In Progress" && (manager || assigned) && (
        <Extension ticket={ticket} manager={manager} send={send} />
      )}
      {manager && (ticket.status === "New" || work) && (
        <PriorityForm key={ticket.priority} ticket={ticket} onSave={(priority) =>
          ticket.status === "New"
            ? change("Under Review", { priority })
            : save(() => api(path + "/priority", { method: "PATCH", body: { priority } }))
        } />
      )}
      {manager && work && <Assignment ticket={ticket} change={change} />}
      {manager && ["New", "Under Review"].includes(ticket.status) && <RejectComplaint change={change} />}
      {assigned && ticket.status === "In Progress" && (
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const note = form.get("note").trim() || null;
          change("Awaiting Confirmation", { note }, form.get("image"));
        }}>
          <label className="block font-semibold">
            Work completed (optional)
            <textarea name="note" rows={3} maxLength={1000} className="portal-field"
              placeholder="e.g. Replaced the faulty keyboard and tested all keys."
              aria-describedby="work-note-help" />
          </label>
          <p id="work-note-help" className="text-xs text-slate-500">
            The reporter and department manager can see your comment. Up to 1,000 characters.
          </p>
          <ImagePicker label="Attach resolution photo" />
          <button className="portal-action"><CircleCheck size={18} /> Issue resolved</button>
        </form>
      )}
      {ticket.status === "Awaiting Confirmation" && (reporter ? (
        <div className="space-y-3 rounded-xl border border-cyan-200 bg-cyan-50 p-4">
          <h3 className="font-semibold">Has the issue been fixed?</h3>
          <p>Confirming sends the fix to the department manager for final approval.</p>
          <button className="portal-action" onClick={() => change("Pending Approval")}>Yes, issue is fixed</button>
          <details>
            <summary className="cursor-pointer font-semibold text-red-700">No, reopen complaint</summary>
            <form className="mt-3" onSubmit={(event) => {
              event.preventDefault();
              change("Reopened", { note: new FormData(event.currentTarget).get("reason").trim() || null });
            }}>
              <label>What still needs attention? (optional)
                <textarea name="reason" rows={2} maxLength={1000} className="portal-field" />
              </label>
              <button className="mt-2 rounded-xl bg-red-700 px-4 py-3 font-semibold text-white">Reopen complaint</button>
            </form>
          </details>
        </div>
      ) : <p className="font-medium text-cyan-800">Waiting for the reporter to confirm the fix.</p>)}
      {ticket.status === "Pending Approval" && (
        <div role="status" className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4">
          <h3 className="font-semibold text-indigo-900">{reporter ? "You confirmed the fix" : "The reporter confirmed the fix"}</h3>
          {manager ? (
            <>
              <p>Review the repair details and any photos above. Approval closes this complaint and lets the reporter rate the service.</p>
              <button type="button" className="portal-action" onClick={() => change("Resolved")}>
                <CircleCheck size={18} /> Approve and close
              </button>
              <ReturnFix ticket={ticket} send={send} />
            </>
          ) : (
            <p>Waiting for final approval from {ticket.manager_name}.</p>
          )}
        </div>
      )}
      {ticket.status === "Resolved" && (
        <div className="space-y-4 rounded-xl bg-green-50 p-4">
          <h3 role="status" className="flex items-center gap-2 font-semibold text-green-800">
            <CircleCheck size={18} />
            {ticket.history.at(-1)?.previous_status === "Pending Approval"
              ? "Approved and closed by " + ticket.manager_name : "Complaint closed"}
          </h3>
          {ticket.feedback ? (
            <div className="space-y-2">
              <p className="font-semibold">{reporter ? "Your feedback" : "Reporter feedback"} · {ticket.feedback.rating}/5</p>
              <p className="whitespace-pre-wrap">{ticket.feedback.comment}</p>
            </div>
          ) : reporter && <Rating save={rate} />}
        </div>
      )}
      {saving && <p role="status">Saving…</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </fieldset>
  );
}
