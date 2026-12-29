
"use client";

import { api, sessionChanged } from "@/lib/api";
import { useState } from "react";
import {
  GraduationCap,
  Users,
  ShieldCheck,
  LockKeyhole,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
} from "lucide-react";

const roles = [
  {
    id: "student",
    title: "Student",
    description: "Access your complaints and campus services.",
    icon: GraduationCap,
  },
  {
    id: "faculty",
    title: "Faculty",
    description: "Report and track your campus concerns.",
    icon: Users,
  },
  {
    id: "management",
    title: "Management",
    description: "Manage complaints and campus operations.",
    icon: ShieldCheck,
  },
];

export default function LoginPage() {
  const [selectedRole, setSelectedRole] = useState("student");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function login(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setError("");
    setBusy(true);
    try {
      const user = await api("/login", {
        method: "POST",
        body: { email: form.get("email"), password: form.get("password"), role: selectedRole },
      });
      sessionChanged();
      window.location.replace("/" + user.role);
    } catch (error) {
      setError(error.message);
      setBusy(false);
    }
  }

  const activeRole = roles.find((role) => role.id === selectedRole);

  return (
    <main className="min-h-screen bg-[#F5FAFD]">


      {/* Login Section */}
<section className="flex min-h-screen items-center justify-center px-4 py-3">        <div className="w-full max-w-5xl">

        

          {/* Main Card */}
          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xl shadow-slate-200/50">
            <div className="grid md:grid-cols-2">

              {/* Left Side */}
<div className="bg-[#168447] p-5 text-white sm:p-7">                <p className="text-sm font-semibold tracking-wider text-green-100">
                  CAMPUSPULSE PORTAL
                </p>

                <h3 className="mt-5 text-3xl font-bold leading-tight">
                  Making your campus
                  <span className="text-green-200"> better, together.</span>
                </h3>

                <p className="mt-5 text-sm leading-7 text-green-50">
                  A smarter way to report campus issues, track complaints
                  and stay connected with university management.
                </p>

                <div className="mt-10 space-y-5">
                  {[
                    "Report campus issues easily",
                    "Track your complaint status",
                    "Stay updated on resolutions",
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-3">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-sm">
                        ✓
                      </div>
                      <span className="text-sm text-green-50">{item}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-7 border-t border-white/20 pt-4 text-xs text-green-100">
                  A better campus starts with your voice.
                </div>
              </div>

              {/* Right Side */}
<div className="p-5 sm:p-7">

  <div className="mb-4">
    <h2 className="text-2xl font-bold tracking-tight text-slate-900">
      Welcome to CampusPulse
    </h2>
    <p className="mt-1 text-xs text-slate-500">
      Your university campus, your voice.
    </p>
  </div>

  <h3 className="text-lg font-bold text-slate-900">
    Sign in to your account
  </h3>

                <p className="mt-2 text-sm text-slate-500">
                  First, select your account type.
                </p>

                {/* Role Selection */}
<div className="mt-4 grid grid-cols-3 gap-2">                  {roles.map((role) => {
                    const Icon = role.icon;
                    const isActive = selectedRole === role.id;

                    return (
                      <button
                        key={role.id}
                        type="button"
                        disabled={busy}
                        aria-pressed={isActive}
                        onClick={() => {
                          setError("");
                          setSelectedRole(role.id);
                          setShowPassword(false);
                        }}
                        className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition-all ${
                          isActive
                            ? "border-[#22A957] bg-[#EAF7EF] text-[#168447] ring-1 ring-[#22A957]/30"
                            : "border-slate-200 bg-white text-slate-500 hover:border-green-200 hover:bg-slate-50"
                        }`}
                      >
                        <Icon size={23} />
                        <span className="text-xs font-semibold">
                          {role.title}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Login Form */}
<div className="mt-5">                  <h4 className="font-semibold text-slate-900">
                    {activeRole.title} Login
                  </h4>

                  <p className="mt-1 text-xs text-slate-500">
                    {activeRole.description}
                  </p>

                  <form className="mt-4 space-y-3" onSubmit={login}>
                    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
                    <div>
                      <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">
                        University Email
                      </label>

                      <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 transition focus-within:border-[#22A957] focus-within:ring-2 focus-within:ring-[#22A957]/10">
                        <Mail size={18} className="text-slate-400" />

                        <input
                          id="email"
                          name="email"
                          type="email"
                          autoComplete="username"
                          required
                          placeholder="Enter your university email"
                          className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">
                        Password
                      </label>

                      <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 transition focus-within:border-[#22A957] focus-within:ring-2 focus-within:ring-[#22A957]/10">
                        <LockKeyhole size={18} className="text-slate-400" />

                        <input
                          type={showPassword ? "text" : "password"}
                          name="password"
                          id="password"
                          autoComplete="current-password"
                          required
                          placeholder="Enter your password"
                          className="w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                        />

                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          className="text-slate-400 transition hover:text-slate-600"
                        >
                          {showPassword ? (
                            <EyeOff size={18} />
                          ) : (
                            <Eye size={18} />
                          )}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={busy}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#22A957] px-5 py-3.5 text-sm font-semibold text-white shadow-md shadow-green-900/10 transition hover:bg-[#168447] active:scale-[0.99]"
                    >
                      {busy ? "Signing in…" : "Sign In"}
                      <ArrowRight size={18} />
                    </button>
                  </form>

                  <p className="mt-6 text-center text-xs text-slate-400">
                    © 2026 CampusPulse · NSU Islamabad
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-400">
            Secure university complaint management portal.
          </p>

        </div>
      </section>
    </main>
  );
}
