
import {
  ClipboardList,
  Clock,
  RefreshCw,
  Search,
  CircleCheck,
  ClipboardCheck,
  BadgeCheck,
  RotateCcw,
  Ban,
  CircleX,
} from "lucide-react";

const stats = [
  {
    title: "Total Complaints",
    key: "total",
    description: "All submitted complaints",
    icon: ClipboardList,
    color: "bg-green-50 text-[#168447]",
  },
  {
    title: "New",
    key: "new",
    description: "Awaiting review",
    icon: Clock,
    color: "bg-amber-50 text-amber-600",
  },
  {
    title: "Under Review",
    key: "under_review",
    description: "Being reviewed",
    icon: Search,
    color: "bg-blue-50 text-blue-600",
  },
  {
    title: "In Progress",
    key: "in_progress",
    description: "Currently being handled",
    icon: RefreshCw,
    color: "bg-violet-50 text-violet-700",
  },
  {
    title: "Awaiting Confirmation",
    key: "awaiting_confirmation",
    description: "Fix submitted",
    icon: ClipboardCheck,
    color: "bg-cyan-50 text-cyan-700",
  },
  {
    title: "Pending Approval",
    key: "pending_approval",
    description: "Reporter confirmed",
    icon: BadgeCheck,
    color: "bg-indigo-50 text-indigo-700",
  },
  {
    title: "Reopened",
    key: "reopened",
    description: "Needs more work",
    icon: RotateCcw,
    color: "bg-rose-50 text-rose-700",
  },
  {
    title: "Resolved",
    key: "resolved",
    description: "Approved fixes",
    icon: CircleCheck,
    color: "bg-green-50 text-[#168447]",
  },
  {
    title: "Withdrawn",
    key: "withdrawn",
    description: "Withdrawn by student",
    icon: Ban,
    color: "bg-slate-100 text-slate-600",
  },
  {
    title: "Rejected",
    key: "rejected",
    description: "Rejected by management",
    icon: CircleX,
    color: "bg-red-50 text-red-700",
  },
];

export default function DashboardStats({ counts }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            key={stat.title}
            className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-4 shadow-sm"
          >
            {/* Green Accent */}
            <div className="absolute left-0 top-0 h-1 w-full bg-[#22A957]" />

            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 break-words text-sm font-semibold text-slate-600">
                {stat.title}
              </p>

              <div className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl sm:flex lg:hidden 2xl:flex ${stat.color}`}>
                <Icon size={18} strokeWidth={2} />
              </div>
            </div>

            <h3 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
              {counts?.[stat.key] ?? "—"}
            </h3>

            <p className="mt-2 text-xs font-medium text-slate-500">
              {stat.description}
            </p>
          </div>
        );
      })}
    </div>
  );
}
