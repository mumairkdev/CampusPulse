
import { Bell, Search, ChevronDown } from "lucide-react";

export default function DashboardHeader() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-8 py-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Hi, Student!
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Welcome back to CampusPulse
        </p>
      </div>

      <div className="flex items-center gap-4">
        {/* Search */}
        <button className="rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50">
          <Search size={19} />
        </button>

        {/* Notifications */}
        <button className="relative rounded-xl border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50">
          <Bell size={19} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        {/* Profile */}
        <button className="flex items-center gap-3 rounded-full border border-slate-200 py-2 pl-2 pr-3 hover:bg-slate-50">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#086B91] text-sm font-semibold text-white">
            ST
          </div>

          <div className="text-left">
            <p className="text-sm font-semibold text-slate-800">
              Student Name
            </p>
            <p className="text-xs text-slate-500">
              Student
            </p>
          </div>

          <ChevronDown size={16} className="text-slate-500" />
        </button>
      </div>
    </header>
  );
}
