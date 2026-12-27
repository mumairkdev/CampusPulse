
"use client";

import { useState } from "react";
import Link from "next/link";
import { Upload, Send, X, CheckCircle2 } from "lucide-react";

import DashboardSidebar from "@/components/layout/dashboard-sidebar";
import DashboardHeader from "@/components/layout/dashboard-header";

export default function SubmitComplaintPage() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);

  function handleImageChange(event) {
    const file = event.target.files?.[0];

    if (file && file.type.startsWith("image/")) {
      setSelectedImage({
        file,
        preview: URL.createObjectURL(file),
      });
    }
  }

  function removeImage() {
    if (selectedImage) {
      URL.revokeObjectURL(selectedImage.preview);
      setSelectedImage(null);
    }
  }

  const fieldClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[#22A957] focus:ring-2 focus:ring-[#22A957]/10";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  return (
<div className="flex min-h-screen flex-col bg-[#F5FAFD] md:flex-row">      <DashboardSidebar />

      <main className="min-w-0 flex-1">
        <DashboardHeader />

        <div className="px-4 py-8 sm:px-8">
          <div className="mx-auto max-w-4xl">

            {/* Page Heading */}
            <div className="mb-7">
              <h1 className="text-2xl font-bold text-slate-900">
                Submit a Complaint
              </h1>
              <p className="mt-2 text-sm text-slate-500">
                Report a campus issue and help us improve your university.
              </p>
            </div>

            {/* Form Card */}
            <div className="rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm sm:p-8">

              {/* Success Message */}
              {isSubmitted && (
                <div className="mb-6 flex gap-4 rounded-xl border border-green-200 bg-[#EAF7EF] p-5">
                  <CheckCircle2
                    size={25}
                    className="shrink-0 text-[#168447]"
                  />

                  <div>
                    <h3 className="font-bold text-[#168447]">
                      Complaint Submitted Successfully!
                    </h3>

                    <p className="mt-1 text-sm text-slate-600">
                      Your complaint has been received. Our management team will review it soon.
                    </p>

                    <p className="mt-2 text-sm font-bold text-[#168447]">
                      Complaint ID: CP-005
                    </p>
                  </div>
                </div>
              )}

              <form
                className="space-y-6"
                onSubmit={(event) => {
                  event.preventDefault();
                  setIsSubmitted(true);
                }}
              >

                {/* Department */}
                <div>
                  <label className={labelClass}>
                    Department *
                  </label>

                  <select required defaultValue="" className={fieldClass}>
                    <option value="" disabled>Select Department</option>
                    <option>Computer Science</option>
                    <option>Management Sciences</option>
                    <option>Social Sciences</option>
                    <option>Other</option>
                  </select>
                </div>

                {/* Location */}
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Building *
                    </label>

                    <select required defaultValue="" className={fieldClass}>
                      <option value="" disabled>Select Building</option>
                      <option>Main Building</option>
                      <option>Academic Block</option>
                      <option>Other</option>
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Room / Lab *
                    </label>

                    <input
                      required
                      type="text"
                      placeholder="e.g. Room 204 or Lab 3"
                      className={fieldClass}
                    />
                  </div>
                </div>

                {/* Issue Category */}
                <div>
                  <label className={labelClass}>
                    Issue Category *
                  </label>

                  <select required defaultValue="" className={fieldClass}>
                    <option value="" disabled>Select Issue Category</option>
                    <option>Projector / Multimedia</option>
                    <option>Furniture (Desk / Chair)</option>
                    <option>Air Conditioning</option>
                    <option>Electricity / Wiring</option>
                    <option>Computer / IT Equipment</option>
                    <option>Cleanliness</option>
                    <option>Other</option>
                  </select>
                </div>

                {/* Priority */}
                <div>
                  <label className={labelClass}>
                    Priority *
                  </label>

                  <select
                    required
                    defaultValue="Medium"
                    className={fieldClass}
                  >
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                    <option>Urgent</option>
                  </select>
                </div>

                {/* Description */}
                <div>
                  <label className={labelClass}>
                    Complaint Description *
                  </label>

                  <textarea
                    required
                    rows={5}
                    placeholder="Describe the issue in detail..."
                    className={`${fieldClass} resize-y`}
                  />
                </div>

                {/* Image Upload */}
                <div>
                  <label className={labelClass}>
                    Attach Image (Optional)
                  </label>

                  {selectedImage ? (
                    <div className="relative max-w-sm overflow-hidden rounded-xl border border-slate-200">
                      <img
                        src={selectedImage.preview}
                        alt="Complaint preview"
                        className="h-52 w-full object-cover"
                      />

                      <button
                        type="button"
                        onClick={removeImage}
                        className="absolute right-3 top-3 rounded-full bg-white p-2 text-red-600 shadow transition hover:bg-red-50"
                      >
                        <X size={18} />
                      </button>

                      <p className="truncate px-3 py-2 text-sm text-slate-600">
                        {selectedImage.file.name}
                      </p>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 px-5 py-8 text-center transition hover:border-[#22A957] hover:bg-[#EAF7EF]/50">
                      <Upload
                        size={28}
                        className="mb-3 text-[#168447]"
                      />

                      <span className="text-sm font-semibold text-slate-700">
                        Click to upload an image
                      </span>

                      <span className="mt-1 text-xs text-slate-400">
                        PNG, JPG or JPEG
                      </span>

                      <input
                        type="file"
                        accept="image/png,image/jpeg"
                        onChange={handleImageChange}
                        className="sr-only"
                      />
                    </label>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
                  <Link
                    href="/student"
                    className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    Cancel
                  </Link>

                  <button
                    type="submit"
                    className="flex items-center gap-2 rounded-xl bg-[#22A957] px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-green-200 transition hover:bg-[#168447] hover:shadow-md"
                  >
                    <Send size={17} />
                    Submit Complaint
                  </button>
                </div>

              </form>
            </div>

            <p className="mt-4 text-center text-xs text-slate-400">
              Fields marked with * are required.
            </p>

          </div>
        </div>
      </main>
    </div>
  );
}
