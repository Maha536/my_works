"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PhotoUrlField } from "@/components/admin/PhotoUrlField";
import { DEFAULT_PANCHAYAT_MAP_EMBED } from "@/lib/panchayat-profile";
import type { PanchayatOfficeImage, PanchayatProfile } from "@prisma/client";

export function AdminPanchayatOfficePanel({
  profile,
  images,
}: {
  profile: PanchayatProfile;
  images: PanchayatOfficeImage[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = (text: string) => {
    setMsg(text);
    router.refresh();
  };

  return (
    <section className="card card-pad space-y-6 border-village-gold/30">
      <div>
        <h2 className="font-display text-lg font-semibold text-village-navy">Office photos, map & info</h2>
        <p className="mt-1 text-sm text-village-navy/60">Shown at the top of the public Panchayat page.</p>
      </div>
      {msg ? <p className="text-sm text-village-navy/70">{msg}</p> : null}
      <ProfileForm profile={profile} onDone={refresh} />
      <AddImageForm onDone={refresh} />
      <ul className="space-y-2">
        {images.map((img) => (
          <ImageRow key={img.id} img={img} onDone={refresh} />
        ))}
      </ul>
    </section>
  );
}

function ProfileForm({ profile, onDone }: { profile: PanchayatProfile; onDone: (m: string) => void }) {
  const [infoEn, setInfoEn] = useState(profile.infoEn ?? "");
  const [infoTe, setInfoTe] = useState(profile.infoTe ?? "");
  const [officeAddress, setOfficeAddress] = useState(profile.officeAddress ?? "");
  const [officeHours, setOfficeHours] = useState(profile.officeHours ?? "");
  const [mapLat, setMapLat] = useState(profile.mapLat != null ? String(profile.mapLat) : "");
  const [mapLng, setMapLng] = useState(profile.mapLng != null ? String(profile.mapLng) : "");
  const [mapPlaceName, setMapPlaceName] = useState(profile.mapPlaceName ?? "");
  const [mapEmbedUrl, setMapEmbedUrl] = useState(
    profile.mapEmbedUrl ?? DEFAULT_PANCHAYAT_MAP_EMBED,
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/panchayat/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        infoEn: infoEn || undefined,
        infoTe: infoTe || undefined,
        officeAddress: officeAddress || undefined,
        officeHours: officeHours || undefined,
        mapLat: mapLat ? Number(mapLat) : undefined,
        mapLng: mapLng ? Number(mapLng) : undefined,
        mapPlaceName: mapPlaceName || undefined,
        mapEmbedUrl: mapEmbedUrl || undefined,
      }),
    });
    const data = (await res.json()) as { error?: string };
    onDone(res.ok ? "Panchayat info & map updated." : (data.error ?? "Save failed."));
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-village-navy/10 bg-white/40 p-4">
      <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Panchayat info & map pin</p>
      <textarea className="input-field" rows={3} placeholder="Info (English)" value={infoEn} onChange={(e) => setInfoEn(e.target.value)} />
      <textarea className="input-field font-te" rows={2} placeholder="Info (Telugu)" value={infoTe} onChange={(e) => setInfoTe(e.target.value)} />
      <input className="input-field" placeholder="Office address" value={officeAddress} onChange={(e) => setOfficeAddress(e.target.value)} />
      <input className="input-field" placeholder="Office hours (e.g. Mon–Sat 10–5)" value={officeHours} onChange={(e) => setOfficeHours(e.target.value)} />
      <input className="input-field" placeholder="Map place name (for Google Maps)" value={mapPlaceName} onChange={(e) => setMapPlaceName(e.target.value)} />
      <div className="grid gap-2 sm:grid-cols-2">
        <input className="input-field" placeholder="Latitude" value={mapLat} onChange={(e) => setMapLat(e.target.value)} />
        <input className="input-field" placeholder="Longitude" value={mapLng} onChange={(e) => setMapLng(e.target.value)} />
      </div>
      <label className="block text-sm">
        Google Maps embed URL
        <textarea
          className="input-field mt-1 font-mono text-xs"
          rows={3}
          value={mapEmbedUrl}
          onChange={(e) => setMapEmbedUrl(e.target.value)}
          placeholder="https://www.google.com/maps/embed?pb=…"
        />
      </label>
      <button type="submit" className="btn-primary">
        Save info & map
      </button>
    </form>
  );
}

function AddImageForm({ onDone }: { onDone: (m: string) => void }) {
  const [imageUrl, setImageUrl] = useState("");
  const [caption, setCaption] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!imageUrl) return;
    const res = await fetch("/api/admin/panchayat/images", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageUrl, caption: caption || undefined }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      onDone(data.error ?? "Could not add photo.");
      return;
    }
    onDone("Photo added to carousel.");
    setImageUrl("");
    setCaption("");
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-village-navy/10 bg-white/40 p-4">
      <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Add office photo</p>
      <PhotoUrlField value={imageUrl} onChange={setImageUrl} folder="panchayat" />
      <input className="input-field" placeholder="Caption (optional)" value={caption} onChange={(e) => setCaption(e.target.value)} />
      <button type="submit" className="btn-secondary">
        Add to scrolling gallery
      </button>
    </form>
  );
}

function ImageRow({ img, onDone }: { img: PanchayatOfficeImage; onDone: (m: string) => void }) {
  async function remove() {
    if (!confirm("Remove this photo?")) return;
    const res = await fetch(`/api/admin/panchayat/images/${img.id}`, { method: "DELETE" });
    onDone(res.ok ? "Photo removed." : "Could not remove.");
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-village-navy/10 bg-white/50 px-3 py-2 text-sm">
      <span className="truncate text-village-navy/80">{img.caption ?? img.imageUrl}</span>
      <button type="button" className="btn-ghost py-1 text-xs text-red-800" onClick={remove}>
        Delete
      </button>
    </li>
  );
}