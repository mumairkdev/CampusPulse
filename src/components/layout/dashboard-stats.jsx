
import {
  ClipboardList,
  Clock,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";

const stats = [
  {
    title: "Total Complaints",
    value: "12",
    description: "All submitted complaints",
    icon: ClipboardList,
    color: "bg-green-50 text-[#168447]",
  },
  {
    title: "Pending",
    value: "04",
    description: "Awaiting review",
    icon: Clock,
    color: "bg-amber-50 text-amber-600",
  },
  {
    title: "In Progress",
    value: "03",
    description: "Currently being handled",
    icon: RefreshCw,
    color: "bg-blue-50 text-blue-600",
  },
  {
    title: "Resolved",
    value: "05",
    description: "Successfully completed",
    icon: CheckCircle2,
    color: "bg-green-50 text-[#168447]",
  },
];

export default function DashboardStats() {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            key={stat.title}
            className="relative overflow-hidden rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"
          >
            {/* Green Accent */}
            <div className="absolute left-0 top-0 h-1 w-full bg-[#22A957]" />

            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-600">
                {stat.title}
              </p>

              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${stat.color}`}>
                <Icon size={21} strokeWidth={2} />
              </div>
            </div>

            <h3 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">
              {stat.value}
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
