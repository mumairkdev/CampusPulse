"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export default function Dialog({ title, close, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}
      className="m-auto max-h-[90dvh] w-[min(92vw,36rem)] rounded-2xl bg-white p-5 text-slate-800 shadow-xl backdrop:bg-slate-900/40 sm:p-7">
      <header className="mb-5 flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold">{title}</h2>
        <button type="button" onClick={close} aria-label="Close" className="rounded-lg p-2 hover:bg-slate-100"><X size={19} /></button>
      </header>
      {children}
    </dialog>
  );
}
