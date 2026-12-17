"use client";

import { useState } from "react";

export function PhotoUrlField({
  value,
  onChange,
  folder = "people",
}: {
  value: string;
  onChange: (url: string) => void;
  folder?: "people" | "nearby" | "events" | "panchayat" | "winners";
}) {
  const [uploading, setUploading] = useState(false);

  async function onFile(file: File | null) {
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.set("file", file);
    form.set("folder", folder);
    const res = await fetch("/api/admin/upload", { method: "POST", body: form });
    setUploading(false);
    const data = (await res.json()) as { imageUrl?: string; error?: string };
    if (res.ok && data.imageUrl) onChange(data.imageUrl);
  }

  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="block flex-1 text-sm">
        Photo URL
        <input className="input-field mt-1" value={value} onChange={(e) => onChange(e.target.value)} placeholder="/people/uploads/…" />
      </label>
      <label className="btn-secondary cursor-pointer text-sm">
        {uploading ? "Uploading…" : "Upload"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={uploading}
          onChange={(e) => onFile(e.target.files?.[0] ?? null)}
        />
      </label>
    </div>
  );
}