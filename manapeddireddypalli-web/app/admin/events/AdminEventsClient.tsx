"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { resolveEventImageUrl, sortEventsBySchedule } from "@/lib/events";
import type { Event } from "@prisma/client";

type EventRow = Pick<
  Event,
  | "id"
  | "slug"
  | "nameEn"
  | "nameTe"
  | "description"
  | "imageUrl"
  | "startsAt"
  | "registrationMode"
  | "sortOrder"
  | "published"
>;

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
}

function toIstInputs(startsAt: Date | null): { date: string; time: string } {
  if (!startsAt) return { date: "", time: "" };
  const date = startsAt.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const time = startsAt.toLocaleTimeString("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return { date, time };
}

export function AdminEventsClient({ events }: { events: EventRow[] }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const sorted = useMemo(() => sortEventsBySchedule(events), [events]);

  return (
    <div className="space-y-8">
      <AddEventForm
        onDone={(msg) => {
          setMessage(msg);
          router.refresh();
        }}
      />

      {message ? <p className="text-sm text-village-navy/70">{message}</p> : null}

      <ul className="space-y-3">
        {sorted.map((e) => (
          <EventEditCard
            key={e.id}
            event={e}
            onDone={(msg) => {
              setMessage(msg);
              router.refresh();
            }}
          />
        ))}
      </ul>
    </div>
  );
}

function AddEventForm({ onDone }: { onDone: (msg: string) => void }) {
  const [nameEn, setNameEn] = useState("");
  const [nameTe, setNameTe] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [description, setDescription] = useState("");
  const [dateIst, setDateIst] = useState("2027-01-15");
  const [timeIst, setTimeIst] = useState("20:00");
  const [registrationMode, setRegistrationMode] = useState("none");
  const [sortOrder, setSortOrder] = useState("");
  const [clearSchedule, setClearSchedule] = useState(false);
  const [imageUrl, setImageUrl] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nameEn,
        nameTe: nameTe || undefined,
        slug: slug || slugify(nameEn),
        description: description || undefined,
        dateIst: clearSchedule ? "" : dateIst,
        timeIst: clearSchedule ? "" : timeIst,
        registrationMode,
        sortOrder: sortOrder ? Number(sortOrder) : undefined,
        imageUrl: imageUrl || undefined,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      onDone(data.error ?? "Could not create event.");
      return;
    }
    onDone(`Added “${nameEn}”. It appears on /sankranthi.`);
    setNameEn("");
    setNameTe("");
    setSlug("");
    setDescription("");
    setImageUrl("");
  }

  return (
    <form onSubmit={submit} className="card card-pad space-y-3 border-village-gold/25">
      <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Add programme</p>
      <p className="text-xs text-village-navy/55">
        Sankranthi lists events by <strong>date &amp; time</strong> (no schedule = bottom). Upload a photo or leave
        blank for the default artwork. Registration slugs rangoli / lottery / cricket use existing signup pages.
      </p>
      <input
        className="input-field"
        placeholder="Name (English) *"
        value={nameEn}
        onChange={(e) => {
          setNameEn(e.target.value);
          if (!slugTouched) setSlug(slugify(e.target.value));
        }}
        required
      />
      <input
        className="input-field font-te"
        placeholder="Name (Telugu, optional)"
        value={nameTe}
        onChange={(e) => setNameTe(e.target.value)}
      />
      <input
        className="input-field"
        placeholder="URL slug (e.g. vesakha-programme)"
        value={slug}
        onChange={(e) => {
          setSlugTouched(true);
          setSlug(e.target.value);
        }}
        required
      />
      <textarea
        className="input-field min-h-[4rem]"
        placeholder="Short description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <EventImageField imageUrl={imageUrl} onChange={setImageUrl} slug={slug || slugify(nameEn)} />
      <label className="flex items-center gap-2 text-sm text-village-navy/70">
        <input type="checkbox" checked={clearSchedule} onChange={(e) => setClearSchedule(e.target.checked)} />
        No fixed date yet (TBA)
      </label>
      {!clearSchedule ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            className="input-field"
            type="date"
            value={dateIst}
            onChange={(e) => setDateIst(e.target.value)}
          />
          <input
            className="input-field"
            type="time"
            value={timeIst}
            onChange={(e) => setTimeIst(e.target.value)}
          />
        </div>
      ) : null}
      <select
        className="input-field"
        value={registrationMode}
        onChange={(e) => setRegistrationMode(e.target.value)}
      >
        <option value="none">Information only (no signup)</option>
        <option value="interest">Show interest (lottery / cricket forms*)</option>
        <option value="self">Self registration (rangoli-style form*)</option>
      </select>
      <input
        className="input-field"
        type="number"
        placeholder="Sort tie-breaker (optional; list uses date/time)"
        value={sortOrder}
        onChange={(e) => setSortOrder(e.target.value)}
        min={0}
      />
      <button type="submit" className="btn-primary w-full sm:w-auto">
        Add event
      </button>
    </form>
  );
}

function EventEditCard({ event, onDone }: { event: EventRow; onDone: (msg: string) => void }) {
  const ist = toIstInputs(event.startsAt);
  const [nameEn, setNameEn] = useState(event.nameEn);
  const [nameTe, setNameTe] = useState(event.nameTe ?? "");
  const [description, setDescription] = useState(event.description ?? "");
  const [dateIst, setDateIst] = useState(ist.date);
  const [timeIst, setTimeIst] = useState(ist.time);
  const [noSchedule, setNoSchedule] = useState(!event.startsAt);
  const [sortOrder, setSortOrder] = useState(String(event.sortOrder));
  const [published, setPublished] = useState(event.published);
  const [imageUrl, setImageUrl] = useState(event.imageUrl ?? "");
  const [open, setOpen] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`/api/admin/events/${event.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nameEn,
        nameTe: nameTe || "",
        description: description || "",
        dateIst: noSchedule ? "" : dateIst,
        timeIst: noSchedule ? "" : timeIst,
        sortOrder: Number(sortOrder),
        published,
        imageUrl,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      onDone(data.error ?? "Update failed.");
      return;
    }
    onDone(`Updated “${nameEn}”.`);
    setOpen(false);
  }

  async function remove() {
    if (!confirm(`Remove or hide “${event.nameEn}”?`)) return;
    const res = await fetch(`/api/admin/events/${event.id}`, { method: "DELETE" });
    const data = (await res.json()) as { message?: string };
    onDone(data.message ?? "Removed.");
  }

  return (
    <li className="card card-pad">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border border-village-navy/10">
          <Image
            src={resolveEventImageUrl({ slug: event.slug, imageUrl: event.imageUrl })}
            alt=""
            fill
            className="object-cover"
            unoptimized
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display font-semibold text-village-navy">{event.nameEn}</p>
          <p className="text-xs text-village-navy/50">
            {event.slug} · {event.registrationMode}
            {!event.published ? " · hidden" : ""}
          </p>
        </div>
        <button type="button" className="btn-secondary py-1.5 text-xs" onClick={() => setOpen(!open)}>
          {open ? "Close" : "Edit"}
        </button>
      </div>
      {open ? (
        <form onSubmit={save} className="mt-4 space-y-3 border-t border-village-navy/10 pt-4">
          <input className="input-field" value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
          <input className="input-field font-te" value={nameTe} onChange={(e) => setNameTe(e.target.value)} />
          <textarea className="input-field min-h-[3rem]" value={description} onChange={(e) => setDescription(e.target.value)} />
          <EventImageField imageUrl={imageUrl} onChange={setImageUrl} slug={event.slug} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={noSchedule} onChange={(e) => setNoSchedule(e.target.checked)} />
            Schedule TBA
          </label>
          {!noSchedule ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <input className="input-field" type="date" value={dateIst} onChange={(e) => setDateIst(e.target.value)} />
              <input className="input-field" type="time" value={timeIst} onChange={(e) => setTimeIst(e.target.value)} />
            </div>
          ) : null}
          <input
            className="input-field"
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            Published on Sankranthi page
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary">
              Save
            </button>
            <button type="button" className="btn-ghost text-village-saffron" onClick={() => void remove()}>
              Delete / hide
            </button>
          </div>
        </form>
      ) : null}
    </li>
  );
}

function EventImageField({
  imageUrl,
  onChange,
  slug,
}: {
  imageUrl: string;
  onChange: (url: string) => void;
  slug: string;
}) {
  const [uploading, setUploading] = useState(false);
  const preview = imageUrl.trim() || resolveEventImageUrl({ slug, imageUrl: null });

  async function onFile(file: File | null) {
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.set("file", file);
    const res = await fetch("/api/admin/events/upload", { method: "POST", body: fd });
    const data = (await res.json()) as { imageUrl?: string; error?: string };
    setUploading(false);
    if (res.ok && data.imageUrl) onChange(data.imageUrl);
    else alert(data.error ?? "Upload failed");
  }

  return (
    <div className="space-y-2 rounded-xl border border-village-navy/10 bg-white/40 p-3">
      <p className="text-xs font-semibold text-village-navy/60">Event picture</p>
      <div className="relative h-28 w-full max-w-xs overflow-hidden rounded-lg border border-village-navy/10">
        <Image src={preview} alt="" fill className="object-cover" unoptimized />
      </div>
      <input
        className="input-field text-sm"
        placeholder="Image URL or /events/uploads/…"
        value={imageUrl}
        onChange={(e) => onChange(e.target.value)}
      />
      <label className="btn-secondary inline-flex cursor-pointer py-2 text-xs">
        {uploading ? "Uploading…" : "Upload JPEG / PNG / WebP"}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={uploading}
          onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
        />
      </label>
      {imageUrl ? (
        <button type="button" className="text-xs text-village-navy/50 underline" onClick={() => onChange("")}>
          Clear custom image (use default art)
        </button>
      ) : null}
    </div>
  );
}