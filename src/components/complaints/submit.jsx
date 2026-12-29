"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { withAccount } from "@/components/layout/portal";
import ComplaintForm from "./complaint-form";
import LabIssues from "./lab-issues";

export default withAccount(Submit);

function Submit({ user: { role } }) {
  const [ticket, setTicket] = useState(null);

  if (ticket) return (
    <section className="portal-card mx-auto max-w-2xl space-y-4 p-8" role="status">
      <CheckCircle2 className="text-green-600" size={36} />
      <h2 className="text-xl font-bold">Complaint {ticket.public_number} submitted</h2>
      <p className="text-slate-600">{ticket.manager_name} received your report for {ticket.room} ({ticket.department}).</p>
      <div className="flex flex-wrap items-center gap-5">
        <Link className="portal-action" href={`/${role}/complaints`}>My Complaints</Link>
        <button className="text-sm font-semibold text-green-700" onClick={() => setTicket(null)}>Submit another</button>
      </div>
    </section>
  );

  return (
    <section className="mx-auto max-w-4xl">
      <h2 className="text-2xl font-bold text-slate-900">Submit a Complaint</h2>
      <p className="mb-7 mt-2 text-sm text-slate-500">Choose a department and location. Your report goes to the selected department’s manager.</p>
      {role === "student" && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
          <span>Already reported? Support the existing issue instead.</span>
          <LabIssues />
        </div>
      )}
      <ComplaintForm
        onSaved={(saved) => { setTicket(saved); window.scrollTo(0, 0); }}
        cancel={<Link href={"/" + role} className="text-sm font-semibold text-slate-600">Cancel</Link>}
      />
    </section>
  );
}
