
import DashboardSidebar from "@/components/layout/dashboard-sidebar";
import DashboardHeader from "@/components/layout/dashboard-header";
import DashboardStats from "@/components/layout/dashboard-stats";
import RecentComplaints from "@/components/student/recent-complaints";
import { Plus } from "lucide-react";
import Link from "next/link";

export default function StudentDashboard() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5FAFD] md:flex-row">
      <DashboardSidebar />

      <main className="min-w-0 flex-1">
        <DashboardHeader />

        <div className="space-y-7 p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                Dashboard Overview
              </h2>

              <p className="mt-2 text-slate-500">
                Track and manage your campus complaints.
              </p>
            </div>

            <Link
              href="/student/submit"
className="flex items-center gap-2 rounded-xl bg-[#22A957] px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-green-200 transition-all hover:bg-[#168447] hover:shadow-md"            >
              <Plus size={18} />
              Submit New Complaint
            </Link>
          </div>

          <DashboardStats />

          <RecentComplaints />
        </div>
      </main>
    </div>
  );
}
