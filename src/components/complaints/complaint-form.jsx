"use client";

import { useState } from "react";
import { ImagePlus, Send, X } from "lucide-react";
import { api, readImage, useApi } from "@/lib/api";

export default function ComplaintForm({ ticket, onSaved, cancel }) {
  const departments = useApi("/room-categories");
  const [department, setDepartment] = useState(ticket?.department || "");
  const [room, setRoom] = useState(ticket?.room || "");
  const [categoryId, setCategoryId] = useState(ticket?.category_id);
  const rooms = departments.data?.[department] || {};
  const categories = rooms[room] || [];
  const selected = categories.find((item) => item.id === categoryId);
  const [busy, setBusy] = useState(false);
  const [photos, setPhotos] = useState(() => [ticket?.image_data, ...(ticket?.extra_images || [])].filter(Boolean));
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const ready = departments.data && Object.keys(departments.data).length;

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
    if (busy || reading || !selected) return;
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
        category_id: selected.id,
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
          {departments.error || (departments.data ? "No available locations." : "Loading locations and categories…")}
          <button type="button" className="ml-3 text-green-700" onClick={departments.refresh}>Retry</button>
        </p>
      ) : (
        <fieldset disabled={busy} className="grid min-w-0 gap-5 text-sm font-semibold text-slate-700 sm:grid-cols-2">
          <label className="sm:col-span-2">Complaint title *
            <input required name="title" defaultValue={ticket?.title} className="portal-field" maxLength={150} placeholder="e.g. Light near the entrance is flickering" />
          </label>
          <label className="flex items-start gap-2 sm:col-span-2">
            <input type="checkbox" name="share_title" defaultChecked={ticket?.share_title ?? true} className="mt-1 accent-green-700" />
            <span>Show this title to students in Open issues
              <span className="mt-1 block text-xs font-normal leading-5 text-slate-500">Leave personal details out of the title. Students can see the location, category, status and support count. Your name, description and photos stay private.</span>
            </span>
          </label>
          <label>Department *
            <select name="department" className="portal-field" required value={department}
              onChange={(event) => {
                setDepartment(event.target.value);
                setRoom("");
                setCategoryId(undefined);
              }}>
              <option value="" disabled>Select a department</option>
              {Object.keys(departments.data).map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <label>Room or area *
            <select name="room" required disabled={!department} value={room} className="portal-field"
              onChange={(event) => {
                setRoom(event.target.value);
                setCategoryId(undefined);
              }}>
              <option value="" disabled>{department ? "Select a room or area" : "Choose a department first"}</option>
              {Object.keys(rooms).map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <fieldset className="min-w-0 sm:col-span-2">
            <legend className="mb-2">Issue category *</legend>
            <p role="status" className="mb-2 font-normal text-slate-600">
              {!room ? "Choose a room or area to see relevant issues."
                : !categories.length ? "No categories are available for this location."
                : categoryId && !selected ? "Your previous category is unavailable here. Choose a new one."
                : `Choose the best match for ${room}.`}
            </p>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((item) => (
                <label key={item.id} className="flex cursor-pointer items-start gap-2 rounded-xl border border-slate-200 p-3 hover:border-green-500 has-checked:border-green-700 has-checked:bg-green-50">
                  <input type="radio" required name="category_id" value={item.id}
                    checked={categoryId === item.id} onChange={() => setCategoryId(item.id)}
                    className="mt-1 shrink-0 accent-green-700" />
                  <span>{item.name}
                    <span className="mt-1 block text-xs font-normal leading-5 text-slate-600">{item.example}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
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
        <button type="submit" disabled={busy || reading || !selected} className="portal-action">
          {ticket ? (busy ? "Saving…" : "Save changes") : <><Send size={17} /> {busy ? "Submitting…" : "Submit Complaint"}</>}
        </button>
      </div>
    </form>
  );
}
