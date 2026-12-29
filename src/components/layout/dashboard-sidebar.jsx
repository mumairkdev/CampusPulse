
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardList,
  PlusCircle,
  CircleHelp,
  Settings,
  LogOut,
  MessageSquareText,
  Menu,
  X,
} from "lucide-react";

export default function DashboardSidebar({ logout, openPanel }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isFaculty = pathname.startsWith("/faculty");
  const isManagement = pathname.startsWith("/management");

  const role = isManagement
    ? "Management"
    : isFaculty
    ? "Faculty"
    : "Student";

  const navigation = isManagement
    ? [
        {
          name: "Dashboard",
          href: "/management",
          icon: LayoutDashboard,
        },
        {
          name: "All Complaints",
          href: "/management/complaints",
          icon: ClipboardList,
        },
        {
          name: "Messages",
          href: "/management/messages",
          icon: MessageSquareText,
        },
      ]
    : [
        {
          name: "Dashboard",
          href: isFaculty ? "/faculty" : "/student",
          icon: LayoutDashboard,
        },
        {
          name: isFaculty ? "All Complaints" : "My Complaints",
          href: isFaculty
            ? "/faculty/complaints"
            : "/student/complaints",
          icon: ClipboardList,
        },
        {
          name: "Submit Complaint",
          href: isFaculty
            ? "/faculty/submit"
            : "/student/submit",
          icon: PlusCircle,
        },
        ...(isFaculty
          ? [
              {
                name: "Messages",
                href: "/faculty/messages",
                icon: MessageSquareText,
              },
            ]
          : []),
      ];

  const navLinkClass = (isActive) =>
    `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 ${
      isActive
        ? "bg-[#22A957] text-white shadow-md shadow-green-200"
        : "text-slate-600 hover:bg-[#EAF7EF] hover:text-[#168447]"
    }`;

  return (
    <>
      {/* Mobile Header */}
      <header className="relative z-40 w-full border-b border-slate-200 bg-white px-4 py-3 md:hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#22A957] text-base font-bold text-white">
              CP
            </div>

            <div>
              <h1 className="text-base font-bold text-slate-900">
                CampusPulse
              </h1>
              <p className="text-xs text-slate-500">
                {role} Portal
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-[#EAF7EF]"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {menuOpen && (
          <div className="absolute left-0 top-full w-full border-b border-slate-200 bg-white px-4 pb-5 pt-4 shadow-lg">
            <p className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
              Main Menu
            </p>

            <nav className="space-y-2">
              {navigation.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setMenuOpen(false)}
                    className={navLinkClass(isActive)}
                  >
                    <Icon size={19} />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => { setMenuOpen(false); openPanel("Help"); }}
                className="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-[#EAF7EF]"
              >
                <CircleHelp size={19} />
                Help & Support
              </button>

              <button
                type="button"
                onClick={() => { setMenuOpen(false); openPanel("Settings"); }}
                className="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 hover:bg-[#EAF7EF]"
              >
                <Settings size={19} />
                Settings
              </button>

              <button
                type="button"
                onClick={() => { setMenuOpen(false); logout(); }}
                className="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50"
              >
                <LogOut size={19} />
                Sign Out
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white px-4 py-6 md:flex">
        <div className="mb-10 flex items-center gap-3 px-2">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#22A957] text-lg font-bold text-white shadow-sm shadow-green-200">
            CP
          </div>

          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              CampusPulse
            </h1>
            <p className="text-xs text-slate-500">
              NSU Islamabad
            </p>
          </div>
        </div>

        <div className="mb-8 rounded-xl border border-green-100 bg-[#EAF7EF] px-4 py-3">
          <p className="text-xs font-medium text-slate-500">
            Portal
          </p>
          <p className="mt-1 text-sm font-bold text-[#168447]">
            {role} Portal
          </p>
        </div>

        <div className="mb-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-400">
          Main Menu
        </div>

        <nav className="flex-1 space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link
                key={item.name}
                href={item.href}
                className={navLinkClass(isActive)}
              >
                <Icon size={19} strokeWidth={2} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={() => { setMenuOpen(false); openPanel("Help"); }}
            className="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-[#EAF7EF] hover:text-[#168447]"
          >
            <CircleHelp size={19} />
            Help & Support
          </button>

          <button
            type="button"
            onClick={() => { setMenuOpen(false); openPanel("Settings"); }}
            className="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 transition hover:bg-[#EAF7EF] hover:text-[#168447]"
          >
            <Settings size={19} />
            Settings
          </button>

          <button
            type="button"
            onClick={() => { setMenuOpen(false); logout(); }}
            className="w-full flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-600 transition hover:bg-red-50"
          >
            <LogOut size={19} />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
