"use client";

import { useState } from "react";
import { ImagePlus, Send, X } from "lucide-react";
import { api, readImage, useApi } from "@/lib/api";

export default function ComplaintForm({ ticket, onSaved, cancel }) {
  const rooms = useApi("/rooms");
  const categories = useApi("/categories");
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState(() => [ticket?.image_data, ...(ticket?.extra_images || [])].filter(Boolean));
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const ready = rooms.data?.length && categories.data?.length;

  async function addPhotos(event) {
    const files = Array.from(event.target.files);
    event.target.value = "";
    if (!files.length || reading) return;
    if (photos.length + files.length > 3) {
      setError("Attach up to three photos. Remove a photo or select fewer files.");
      return;
    }
    setReading(true);
    setError("");
    try {
      const added = await Promise.all(files.map(async (file) => {
        const photo = await readImage(file);
        if (!photo) throw new Error("An empty file cannot be attached.");
        return photo;
      }));
      setPhotos([...photos, ...added]);
    } catch (error) {
      setError(error.message);
    } finally {
      setReading(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    if (busy || reading) return;
    const fields = new FormData(event.currentTarget);
    const title = fields.get("title").trim();
    const description = fields.get("description").trim();
    if (!title || description.length < 10) {
      setError("Enter a title and a description of at least 10 characters.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const body = {
        category_id: Number(fields.get("category_id")),
        title,
        department: fields.get("department"),
        room: fields.get("room"),
        description,
        image_data: photos[0] || null,
        extra_images: photos.slice(1),
        share_title: fields.has("share_title"),
      };
      if (ticket) body.expected_event_id = ticket.history.at(-1)?.id;
      const saved = await api(ticket ? "/complaints/" + ticket.id : "/complaints", {
        method: ticket ? "PATCH" : "POST",
        body,
      });
      onSaved(saved);
      window.dispatchEvent(new Event("complaints-changed"));
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={ticket ? "space-y-4" : "portal-card space-y-6 p-5 sm:p-8"} onSubmit={submit}>
      {!ready ? (
        <p role="status" className="text-sm text-slate-700">
          {rooms.error || categories.error || (rooms.data && categories.data ? "No available rooms or categories." : "Loading rooms and categories…")}
          <button type="button" className="ml-3 text-green-700" onClick={() => { rooms.refresh(); categories.refresh(); }}>Retry</button>
        </p>
      ) : (
        <fieldset disabled={busy} className="grid min-w-0 gap-5 text-sm font-semibold text-slate-700 sm:grid-cols-2">
          <label className="sm:col-span-2">Complaint title *
            <input required name="title" defaultValue={ticket?.title} className="portal-field" maxLength={150} placeholder="e.g. Projector has no signal" />
          </label>
          <label className="flex items-start gap-2 sm:col-span-2">
            <input type="checkbox" name="share_title" defaultChecked={ticket?.share_title ?? true} className="mt-1 accent-green-700" />
            <span>Show this title to students in Open lab issues
              <span className="mt-1 block text-xs font-normal leading-5 text-slate-500">Leave personal details out of the title. Students can see the lab, category, status and support count. Your name, description and photos stay private.</span>
            </span>
          </label>
          <label>Department
            <input name="department" className="portal-field bg-slate-50" readOnly value="Computer Science" />
          </label>
          <label>Room *
            <select name="room" required defaultValue={ticket?.room || ""} className="portal-field">
              <option value="" disabled>Select a lab</option>
              {rooms.data.map((room) => <option key={room} value={room}>{room}</option>)}
            </select>
          </label>
          <label className="sm:col-span-2">Issue category *
            <select name="category_id" required defaultValue={ticket?.category_id || ""} className="portal-field">
              <option value="" disabled>Select issue category</option>
              {categories.data.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          <label className="sm:col-span-2">Complaint description *
            <textarea name="description" defaultValue={ticket?.description} className="portal-field" required minLength={10} rows={5} placeholder="Describe the issue in at least 10 characters." />
          </label>
          <div className="space-y-3 sm:col-span-2">
            <p>Report photos ({photos.length}/3) <span className="font-normal text-slate-500"> · Optional · PNG or JPEG, up to 3 MB each</span></p>
            <div className="grid grid-cols-3 gap-3">
              {photos.map((photo, index) => (
                <div key={index} className="relative rounded-xl border border-slate-200 bg-slate-50">
                  <img src={photo} alt={"Report photo " + (index + 1)} className="h-28 w-full rounded-xl object-contain" />
                  <button type="button" disabled={reading} aria-label={"Remove photo " + (index + 1)}
                    className="absolute right-1 top-1 rounded-full bg-white p-1.5 shadow"
                    onClick={() => { setPhotos(photos.filter((_, i) => i !== index)); setError(""); }}>
                    <X size={16} />
                  </button>
                </div>
              ))}
              {photos.length < 3 && (
                <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 text-center text-xs text-green-800 hover:border-green-600 focus-within:ring-2">
                  <ImagePlus size={22} />{reading ? "Reading…" : "Add photos"}
                  <input type="file" disabled={reading} accept="image/png,image/jpeg" multiple className="sr-only" onChange={addPhotos} />
                </label>
              )}
            </div>
          </div>
        </fieldset>
      )}
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
      <div className="flex flex-wrap items-center justify-end gap-5 border-t border-slate-100 pt-5">
        {!busy && cancel}
        <button type="submit" disabled={busy || reading || !ready} className="portal-action">
          {ticket ? (busy ? "Saving…" : "Save changes") : <><Send size={17} /> {busy ? "Submitting…" : "Submit Complaint"}</>}
        </button>
      </div>
    </form>
  );
}
