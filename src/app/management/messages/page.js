
"use client";

import { useState } from "react";
import DashboardSidebar from "@/components/layout/dashboard-sidebar";
import DashboardHeader from "@/components/layout/dashboard-header";
import {
  MessageSquareText,
  Send,
  Paperclip,
  ArrowLeft,
  MoreVertical,
} from "lucide-react";
import Link from "next/link";

const initialMessages = [
  {
    id: 1,
    sender: "faculty",
    text: "I wanted to discuss the maintenance issue in our department.",
    time: "10:30 AM",
  },
  {
    id: 2,
    sender: "management",
    text: "Certainly. Please share the details of the issue.",
    time: "10:35 AM",
  },
  {
    id: 3,
    sender: "faculty",
    text: "The air conditioning in our department is not working properly.",
    time: "10:40 AM",
  },
];

export default function ManagementMessagesPage() {
  const [messages, setMessages] = useState(initialMessages);
  const [message, setMessage] = useState("");

  function handleSendMessage(e) {
    e.preventDefault();

    if (!message.trim()) return;

    const newMessage = {
      id: Date.now(),
      sender: "management",
      text: message.trim(),
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((previous) => [...previous, newMessage]);
    setMessage("");
  }

  return (
<div className="flex min-h-screen flex-col bg-[#F5FAFD] md:flex-row">
        <DashboardSidebar />

      <main className="min-w-0 flex-1">
        <DashboardHeader />

        <div className="space-y-6 p-5 md:p-8">
          <div>
            <Link
              href="/management"
              className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#168447] hover:underline"
            >
              <ArrowLeft size={16} />
              Back to Dashboard
            </Link>

            <h1 className="text-2xl font-bold text-slate-900">
              Faculty Communication
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Communicate with faculty members and respond to their messages.
            </p>
          </div>

          <section className="overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 md:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EAF7EF]">
                  <MessageSquareText
                    size={21}
                    className="text-[#168447]"
                  />
                </div>

                <div>
                  <h2 className="font-bold text-slate-900">
                    Faculty Member
                  </h2>
                  <p className="mt-1 text-xs text-green-600">
                    Faculty Communication Channel
                  </p>
                </div>
              </div>

              <button
                type="button"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="More options"
              >
                <MoreVertical size={20} />
              </button>
            </div>

            <div className="flex min-h-[400px] flex-col gap-5 bg-[#F8FCF9] p-5 md:p-6">
              <div className="text-center">
                <span className="rounded-full bg-white px-4 py-2 text-xs font-medium text-slate-500 shadow-sm">
                  Today
                </span>
              </div>

              {messages.map((item) => {
                const isManagement = item.sender === "management";

                return (
                  <div
                    key={item.id}
                    className={`flex ${
                      isManagement ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm md:max-w-[75%] ${
                        isManagement
                          ? "rounded-br-sm bg-[#22A957] text-white"
                          : "rounded-bl-sm border border-slate-100 bg-white text-slate-800"
                      }`}
                    >
                      <p className="text-sm leading-6">{item.text}</p>

                      <p
                        className={`mt-2 text-right text-[10px] ${
                          isManagement
                            ? "text-green-100"
                            : "text-slate-400"
                        }`}
                      >
                        {isManagement ? "You" : "Faculty"} · {item.time}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSendMessage}
              className="flex items-center gap-3 border-t border-slate-100 p-4"
            >
              <button
                type="button"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-[#168447]"
                aria-label="Attach file (demo only)"
              >
                <Paperclip size={20} />
              </button>

              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your reply..."
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[#22A957] focus:ring-2 focus:ring-green-100"
              />

              <button
                type="submit"
                disabled={!message.trim()}
                className="flex items-center gap-2 rounded-xl bg-[#22A957] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#168447] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={17} />
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
