"use client";

import { useEffect, useRef, useState } from "react";
import { MessageSquareText, Send } from "lucide-react";
import { api, readImage, useApi } from "@/lib/api";
import { withAccount } from "@/components/layout/portal";
import ImagePicker from "@/components/image-picker";

function Attachment({ path }) {
  const [open, setOpen] = useState(false);
  const { data, error } = useApi(open ? path : null);
  return (
    <div className="mt-1">
      <button className="text-xs underline" onClick={() => setOpen(!open)}>
        {open ? "Hide image" : "View image"}
      </button>
      {open && (data ? <img src={data.image_data} alt="Message attachment" className="mt-2 max-h-72 rounded-lg" /> : <p>{error || "Loading…"}</p>)}
    </div>
  );
}

function Conversation({ contact, user, onSend }) {
  const path = "/messages/" + contact.id;
  const [before, setBefore] = useState(null);
  const { data, error, refresh } = useApi(before ? path + "?before=" + before : path, before ? 0 : 5000);
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const [picker, setPicker] = useState(0);
  const list = useRef(null);
  const latest = data?.at(-1)?.id;

  useEffect(() => {
    if (list.current) list.current.scrollTop = before ? 0 : list.current.scrollHeight;
  }, [latest, before]);

  async function send(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const body = fields.get("body").trim();
    if (!body && !fields.get("image")?.size) {
      setFailure("Write a message or attach an image.");
      return;
    }
    setFailure("");
    setBusy(true);
    try {
      const image_data = await readImage(fields.get("image"));
      await api(path, { method: "POST", body: { body, image_data } });
      form.reset();
      setPicker((value) => value + 1);
      setBefore(null);
      refresh();
      onSend();
    } catch (error) {
      setFailure(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap justify-between gap-2 border-b border-slate-100 px-5 pb-4 text-sm font-medium text-green-700">
        {data?.length === 50 && <button onClick={() => setBefore(data[0].id)}>Earlier messages</button>}
        {before && <button onClick={() => setBefore(null)}>Latest messages</button>}
        <button onClick={refresh}>Refresh</button>
      </div>
      <div ref={list} className="flex h-[45vh] min-h-64 flex-col gap-4 overflow-y-auto bg-[#F8FCF9] p-4" aria-live="polite">
        {error && <p role="alert" className="text-red-700">{error}</p>}
        {!data && !error && <p>Loading messages…</p>}
        {data?.length === 0 && <p className="text-center text-sm text-slate-500">{before ? "No earlier messages." : "Start a conversation with " + contact.full_name + "."}</p>}
        {data?.map((message) => {
          const mine = message.sender_id === user.id;
          return (
            <div key={message.id} className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${mine
              ? "self-end rounded-br-sm bg-[#168447] text-white"
              : "self-start rounded-bl-sm bg-white text-slate-800"}`}>
              <p className="whitespace-pre-wrap break-words">{message.body}</p>
              {message.has_image && <Attachment path={path + "/" + message.id + "/image"} />}
              <p className="mt-2 text-right text-xs opacity-80">
                {mine ? "You" : contact.full_name} · {new Date(message.created_at).toLocaleString()}
              </p>
            </div>
          );
        })}
      </div>
      <form onSubmit={send} className="border-t border-slate-100 p-4">
        {failure && <p role="alert" className="mb-2 text-sm text-red-700">{failure}</p>}
        <fieldset disabled={busy} className="flex min-w-0 flex-wrap items-center gap-2">
          <ImagePicker key={picker} compact />
          <input name="body" maxLength={2000} aria-label="Message" placeholder="Write a message…" className="min-w-24 flex-1 rounded-xl border border-slate-200 px-3 py-3 text-sm" />
          <button type="submit" aria-label="Send message" className="portal-action">
            <Send size={17} /><span className="hidden sm:inline">{busy ? "Sending…" : "Send"}</span>
          </button>
        </fieldset>
      </form>
    </>
  );
}

export default withAccount(Messages);

function Messages({ user }) {
  const manager = user.role === "management";
  const contacts = useApi("/messages/contacts", 10000);
  const [selected, setSelected] = useState("");
  const contact = contacts.data?.find((item) => String(item.id) === selected);
  return (
    <>
      <h2 className="text-2xl font-bold text-slate-900">{manager ? "Faculty Communication" : "Communication with Management"}</h2>
      <section className="portal-card">
        <div className="flex items-center gap-4 p-5">
          <MessageSquareText size={22} className="shrink-0 text-green-700" />
          <label className="min-w-0 flex-1 text-sm font-semibold">
            {manager ? "Faculty member" : "Manager"}
            <select className="portal-field" value={selected} onChange={(event) => setSelected(event.target.value)}>
              <option value="">Select a conversation</option>
              {contacts.data?.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.full_name} · {item.email}{item.last_message ? " · " + new Date(item.last_message).toLocaleString() : ""}
                </option>
              ))}
            </select>
          </label>
        </div>
        {contacts.error && <p className="p-5 text-red-700" role="alert">{contacts.error} <button onClick={contacts.refresh}>Retry</button></p>}
        {!contacts.data && !contacts.error && <p className="p-5">Loading contacts…</p>}
        {contacts.data?.length === 0 && <p className="p-5 text-slate-500">{manager ? "Faculty contacts appear when they message you or report an issue in your department." : "No department manager available."}</p>}
        {contact && <Conversation key={contact.id} user={user} contact={contact} onSend={contacts.refresh} />}
      </section>
    </>
  );
}
