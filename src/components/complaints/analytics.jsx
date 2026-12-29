"use client";

import { useApi } from "@/lib/api";

function Bars({ title, rows, color }) {
  const scale = Math.max(1, ...(rows || []).map((item) => item.value));
  return (
    <section className="min-w-0 text-sm">
      <h4 className="mb-4 font-semibold text-slate-800">{title}</h4>
      {!rows?.length && <p className="text-slate-500">No reports yet.</p>}
      <dl className="space-y-3">
        {rows?.map(({ label, value }) => (
          <div key={label}>
            <div className="flex justify-between gap-2 text-xs text-slate-600">
              <dt>{label}</dt><dd className="font-semibold tabular-nums">{value}</dd>
            </div>
            <div aria-hidden="true" className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className={"h-full rounded-full " + color} style={{ width: (100 * value / scale) + "%" }} />
            </div>
          </div>
        ))}
      </dl>
    </section>
  );
}

function duration(hours) {
  if (hours == null) return "—";
  if (hours < 1) return hours < 1 / 60 ? "< 1 min" : Math.round(hours * 60) + " min";
  if (hours < 24) return hours.toFixed(1) + " h";
  return (hours / 24).toFixed(1) + " days";
}

export default function Analytics() {
  const { data, error, refresh } = useApi("/analytics", 30000);
  if (!data) return <div className="portal-card p-5 text-sm">{error || "Loading analytics…"} {error && <button onClick={refresh}>Retry</button>}</div>;
  const percent = data.eligible ? Math.round(100 * data.resolved / data.eligible) : 0;
  const monthlyMax = Math.max(1, ...data.months.map((item) => item.value));
  return (
    <section className="portal-card p-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-slate-900">Department complaint analytics</h3>
        <span className="text-xs text-slate-500">All time except monthly trend</span>
      </div>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <Bars title="Reports by location" rows={data.labs} color="bg-[#168447]" />
        <Bars title="Most reported categories" rows={data.categories} color="bg-[#086B91]" />
        <section>
          <h4 className="text-sm font-semibold text-slate-800">Monthly reports</h4>
          <div className="mt-4 flex gap-2">
            {data.months.map(({ label, value }) => (
              <div key={label} className="flex-1 text-center text-xs text-slate-600">
                <p>{value}</p>
                <div className="mx-auto my-2 flex h-24 max-w-7 items-end rounded-t bg-slate-50">
                  <div className="w-full rounded-t bg-violet-500" style={{ height: (100 * value / monthlyMax) + "%" }} />
                </div>
                <span>{label}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="text-sm text-slate-600">
          <h4 className="font-semibold text-slate-800">Resolution rate</h4>
          <p className="mt-2 text-2xl font-bold text-[#168447]">{data.eligible ? percent + "%" : "—"}</p>
          <div className="my-2 h-2 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full bg-[#168447]" style={{ width: percent + "%" }} />
          </div>
          <p className="text-xs">{data.resolved} resolved · {data.eligible - data.resolved} unresolved</p>
          {data.total > data.eligible && <p className="mt-1 text-xs">Excludes {data.total - data.eligible} withdrawn or rejected complaints.</p>}
          <dl className="mt-4 space-y-2 text-xs">
            <div className="flex justify-between gap-2"><dt>Avg. time to close</dt><dd className="font-bold">{duration(data.average_hours)}</dd></div>
            <div className="flex justify-between gap-2"><dt>Feedback ({data.ratings})</dt><dd className="font-bold">{data.ratings ? data.average_rating + " / 5" : "—"}</dd></div>
          </dl>
        </section>
      </div>
    </section>
  );
}
