"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { api, sessionChanged, useApi } from "@/lib/api";
import DashboardHeader from "./dashboard-header";
import DashboardSidebar from "./dashboard-sidebar";

const Account = createContext(null);

// Keep the route in the layout's render tree while /me is pending. Only
// mount the page's data-fetching components once the role has been verified.
export function withAccount(Page) {
  return function ProtectedPage(props) {
    const { user, error, refresh } = useContext(Account);
    if (error) return (
      <div className="text-center">
        <p role="alert">{error}</p>
        <button onClick={refresh} className="mt-4 text-green-700">Retry</button>
      </div>
    );
    if (!user) return <p role="status" className="text-center">Opening your portal…</p>;
    return <Page {...props} user={user} />;
  };
}

export default function Portal({ children, role }) {
  const { data: user, error, refresh } = useApi("/me", 60000);
  const [panel, setPanel] = useState("");
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    if (user && user.role !== role) window.location.replace("/" + user.role);
  }, [user, role]);

  useEffect(() => {
    const channel = "BroadcastChannel" in window ? new BroadcastChannel("campuspulse-session") : null;
    if (channel) channel.onmessage = () => window.location.reload();
    const revalidate = (event) => { if (event.persisted) window.location.reload(); };
    window.addEventListener("pageshow", revalidate);
    return () => {
      channel?.close();
      window.removeEventListener("pageshow", revalidate);
    };
  }, []);

  async function logout() {
    try {
      await api("/logout", { method: "POST" });
      sessionChanged();
      window.location.replace("/login");
    } catch (error) {
      setLogoutError(error.message);
    }
  }

  const account = user?.role === role ? user : null;

  return (
    <Account.Provider value={{ user: account, error, refresh }} key={account?.id}>
      <div className="flex min-h-screen flex-col bg-[#F5FAFD] md:flex-row">
        {account && <DashboardSidebar logout={logout} openPanel={setPanel} />}
        <main className="min-w-0 flex-1">
          {account && <DashboardHeader user={account} panel={panel} openPanel={setPanel} />}
          {account && logoutError && <p role="alert" className="p-4 text-red-700">{logoutError}</p>}
          <div className="space-y-6 p-4 sm:p-8">{children}</div>
        </main>
      </div>
    </Account.Provider>
  );
}
