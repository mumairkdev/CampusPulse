"use client";

import { useRef, useState } from "react";
import { Paperclip, X } from "lucide-react";
import { readImage } from "@/lib/api";

export default function ImagePicker({ compact = false, label = "Attach image" }) {
  const input = useRef(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  async function choose(event) {
    const file = event.target.files[0];
    setPreview("");
    setError("");
    try {
      const image = await readImage(file);
      if (input.current?.files[0] === file) setPreview(image);
    } catch (error) {
      if (input.current) input.current.value = "";
      setError(error.message);
    }
  }

  return (
    <div>
      <input className="hidden" ref={input} type="file" name="image" accept="image/png,image/jpeg" onChange={choose} />
      {preview ? (
        <div className="flex items-center gap-3">
          <img src={preview} className={compact ? "h-14 w-14 rounded-lg object-cover" : "max-h-48 max-w-[80%] rounded-lg"} alt="Attachment preview" />
          <button type="button" aria-label="Remove image" onClick={() => { input.current.value = ""; setPreview(""); }}><X size={20} /></button>
        </div>
      ) : (
        <button type="button" onClick={() => input.current.click()} aria-label={label}
          className={compact ? "p-2 text-slate-600" : "flex w-full items-center justify-center gap-3 rounded-xl border-2 border-dashed border-slate-200 p-5 text-sm text-slate-600 hover:border-green-600"}>
          <Paperclip size={19} />{!compact && label + " (optional) · PNG or JPEG up to 3 MB"}
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
