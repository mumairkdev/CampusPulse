"use client";

import { useState } from "react";
import { useApi } from "@/lib/api";
import Dialog from "@/components/dialog";
import TicketActions from "./ticket-actions";
import ComplaintForm from "./complaint-form";
import { workEventLabel } from "@/lib/event-label";

function Photo({ title, image, date, by }) {
  return (
    <figure className="min-w-0">
      <figcaption className="mb-2">
        <p className="font-semibold">{title}</p>
        <time className="text-xs text-slate-500">{new Date(date).toLocaleString()}</time>
      </figcaption>
      {image ? (
        <img src={image} alt={title} className="h-48 w-full rounded-xl bg-slate-100 object-contain sm:h-56" />
      ) : (
        <div className="grid h-24 place-items-center rounded-xl border border-dashed border-slate-300 text-xs text-slate-500 sm:h-56">No photo attached</div>
      )}
      {by && <p className="mt-1 text-xs text-slate-500">Submitted by {by}</p>}
    </figure>
  );
}

function EarlierPhoto({ path }) {
  const [open, setOpen] = useState(false);
  const { data, error } = useApi(open ? path : null);
  return (
    <div>
      <button className="text-xs font-medium text-green-700 underline" onClick={() => setOpen(!open)}>
        {open ? "Hide photo" : "View earlier repair photo"}
      </button>
      {open && (data ? <img src={data.image_data} alt="Earlier repair" className="mt-2 max-h-72 rounded-xl" /> : <p>{error || "Loading…"}</p>)}
    </div>
  );
}

export default function TicketDialog({ id, user, close }) {
  const path = "/complaints/" + id;
  const { data: ticket, error, refresh, update } = useApi(path, 10000);
  const fix = ticket?.history.findLast((event) => event.new_status === "Awaiting Confirmation");
  const hasFix = Boolean(ticket?.resolved_by_name);
  const [editingEvent, setEditingEvent] = useState(null);
  const latest = ticket?.history.at(-1);
  const returned = ticket?.status === "In Progress" &&
    ticket.history.findLast((event) => event.new_status !== event.previous_status);
  const photos = [ticket?.image_data, ...(ticket?.extra_images || [])].filter(Boolean);
  const editable = ticket?.status === "New" && user.role === "student" && user.id === ticket.reporter_id;
  if (editable && editingEvent === latest?.id) {
    return (
      <Dialog title={"Edit " + ticket.public_number} close={close}>
        <ComplaintForm ticket={ticket} onSaved={(saved) => { setEditingEvent(null); update(saved); }}
          cancel={<button type="button" className="text-sm font-semibold text-slate-600" onClick={() => setEditingEvent(null)}>Cancel</button>} />
      </Dialog>
    );
  }
  return (
    <Dialog title={ticket?.public_number || "Complaint"} close={close}>
      {error && <p role="alert">{error} <button onClick={refresh}>Retry</button></p>}
      {!ticket && !error && <p>Loading complaint…</p>}
      {ticket && (
        <div className="space-y-5 break-words text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="min-w-0 text-lg font-semibold">{ticket.title}</h3>
            <span role="status" className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{ticket.status}</span>
          </div>
          {ticket.status === "Rejected" && (
            <section className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-900">
              <h3 className="font-semibold">Reason for rejection from {ticket.manager_name}</h3>
              <p className="mt-2 whitespace-pre-wrap">{latest?.note}</p>
            </section>
          )}
          {ticket.status === "Withdrawn" && <p className="rounded-xl bg-slate-100 p-3">The student withdrew this complaint before review.</p>}
          {returned?.event_kind === "returned" && (
            <section className="rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-indigo-950">
              <h3 className="font-semibold">Management returned this fix for more work</h3>
              <p className="mt-2 whitespace-pre-wrap">{returned.note}</p>
            </section>
          )}
          <dl className="grid grid-cols-2 gap-3">
            {Object.entries({
              Department: ticket.department,
              Location: ticket.room || "Not specified",
              Category: ticket.category,
              Priority: ticket.priority || "Not set",
              "Also affected": ticket.support_count + (ticket.support_count === 1 ? " student" : " students"),
              Deadline: ticket.due_date || "Not set",
              Reporter: ticket.reporter_id == null ? "Student" : ticket.reporter_name + " (" + ticket.reporter_role + ")",
              Manager: ticket.manager_name,
              Faculty: ticket.faculty_name || "Not assigned",
              Reported: new Date(ticket.created_at).toLocaleString(),
            }).map(([label, value]) => (
              <div key={label}><dt className="text-xs text-slate-500">{label}</dt><dd className="font-medium">{value}</dd></div>
            ))}
          </dl>
          <p className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 leading-6">{ticket.description}</p>
          {(photos.length > 0 || hasFix) && (
            <div className={hasFix || photos.length > 1 ? "grid gap-4 sm:grid-cols-2" : ""}>
              {(photos.length ? photos : [null]).map((image, index) => (
                <Photo key={index} title={photos.length > 1 ? "Report photo " + (index + 1) + " of " + photos.length : "Before · Original report"}
                  image={image} date={ticket.created_at} />
              ))}
              {hasFix && <Photo title="After · Faculty fix" image={ticket.resolution_image_data}
                date={fix?.changed_at || ticket.updated_at} by={ticket.resolved_by_name} />}
            </div>
          )}
          {hasFix && fix?.note && (
            <section className="rounded-xl border border-green-100 bg-green-50 p-4">
              <h3 className="font-semibold text-green-900">Work completed by {ticket.resolved_by_name}</h3>
              <p className="mt-2 whitespace-pre-wrap leading-6">{fix.note}</p>
            </section>
          )}
          {ticket.status === "Reopened" && (
            <p className="rounded-lg bg-rose-50 p-3 text-rose-800">Returned to management. {ticket.history.at(-1)?.note}</p>
          )}
          <TicketActions key={latest?.id} ticket={ticket} user={user} update={update} refresh={refresh}
            onEdit={editable ? () => setEditingEvent(latest?.id) : null} />
          <h3 className="border-t border-slate-100 pt-4 font-semibold">Status history</h3>
          <ol className="ml-2 space-y-4 border-l-2 border-green-100">
            {ticket.history.map((event) => (
              <li key={event.id} className="relative pl-5">
                <span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-[#22A957]" />
                <p className="font-semibold text-[#168447]">
                  {historyLabel(event, ticket)}
                </p>
                <time className="text-xs text-slate-500">{new Date(event.changed_at).toLocaleString()}</time>
                {event.note && event.new_status !== "Rejected" && !(hasFix && event.id === fix?.id) && (
                  <p className="mt-1 whitespace-pre-wrap">{event.note}</p>
                )}
                {event.has_photo && <EarlierPhoto path={path + "/history/" + event.id + "/photo"} />}
              </li>
            ))}
          </ol>
        </div>
      )}
    </Dialog>
  );
}

function historyLabel(event, ticket) {
  const work = workEventLabel(event);
  if (work) return work;
  if (event.new_status === "New" && event.previous_status === "New") return "Complaint edited by student";
  if (event.new_status === "Rejected") return "Rejected by " + ticket.manager_name;
  if (event.new_status === "Withdrawn") return "Withdrawn by student";
  if (event.new_status === "Awaiting Confirmation" && event.faculty_name) return "Fix submitted by " + event.faculty_name + " · Awaiting Confirmation";
  if (event.new_status === "In Progress" && event.faculty_name) return "Assigned to " + event.faculty_name + (event.event_date ? " · Due " + event.event_date : " · In Progress");
  if (event.new_status === "Pending Approval") return "Reporter confirmed · Pending Approval";
  if (event.previous_status === "Pending Approval" && event.new_status === "Resolved") {
    return "Approved by " + ticket.manager_name + " · Resolved";
  }
  return event.new_status;
}
