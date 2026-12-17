"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PhotoUrlField } from "@/components/admin/PhotoUrlField";
import { nearbySections } from "@/lib/nearby-places";
import type { NearbyCategory, NearbyPlace } from "@prisma/client";

export function AdminNearbyClient({ places }: { places: NearbyPlace[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = (text: string) => {
    setMsg(text);
    router.refresh();
  };

  return (
    <div className="space-y-8">
      {msg ? <p className="text-sm text-village-navy/70">{msg}</p> : null}
      <AddPlaceForm onDone={refresh} />
      <ul className="space-y-3">
        {places.map((p) => (
          <PlaceEditCard key={p.id} place={p} onDone={refresh} />
        ))}
      </ul>
    </div>
  );
}

function AddPlaceForm({ onDone }: { onDone: (m: string) => void }) {
  const [category, setCategory] = useState<NearbyCategory>("BANK");
  const [nameEn, setNameEn] = useState("");
  const [nameTe, setNameTe] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [distanceLabel, setDistanceLabel] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [sortOrder, setSortOrder] = useState("0");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/nearby", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category,
        nameEn,
        nameTe: nameTe || undefined,
        phone: phone || undefined,
        address: address || undefined,
        description: description || undefined,
        distanceLabel: distanceLabel || undefined,
        websiteUrl,
        photoUrl: photoUrl || undefined,
        sortOrder: Number(sortOrder),
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      onDone(data.error ?? "Could not add.");
      return;
    }
    onDone(`Added “${nameEn}”.`);
    setNameEn("");
    setNameTe("");
    setPhone("");
    setAddress("");
    setDescription("");
    setDistanceLabel("");
    setWebsiteUrl("");
    setPhotoUrl("");
  }

  return (
    <form onSubmit={submit} className="card card-pad space-y-3 border-village-gold/25">
      <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Add nearby place</p>
      <label className="text-sm block">
        Section
        <select className="input-field mt-1" value={category} onChange={(e) => setCategory(e.target.value as NearbyCategory)}>
          {nearbySections.map((s) => (
            <option key={s.category} value={s.category}>
              {s.title}
            </option>
          ))}
        </select>
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="input-field" placeholder="Name" value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
        <input className="input-field font-te" placeholder="Telugu name" value={nameTe} onChange={(e) => setNameTe(e.target.value)} />
        <input className="input-field" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className="input-field" placeholder="Distance label (e.g. 12 km)" value={distanceLabel} onChange={(e) => setDistanceLabel(e.target.value)} />
        <input className="input-field sm:col-span-2" placeholder="Address" value={address} onChange={(e) => setAddress(e.target.value)} />
        <textarea
          className="input-field sm:col-span-2"
          rows={2}
          placeholder="Notes (bus route numbers, timings, etc.)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        <input className="input-field sm:col-span-2" placeholder="Website URL" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} />
        <input className="input-field" placeholder="Sort order" value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} />
      </div>
      <PhotoUrlField value={photoUrl} onChange={setPhotoUrl} folder="nearby" />
      <button type="submit" className="btn-primary">
        Add to /nearby
      </button>
    </form>
  );
}

function PlaceEditCard({ place, onDone }: { place: NearbyPlace; onDone: (m: string) => void }) {
  const [category, setCategory] = useState(place.category);
  const [nameEn, setNameEn] = useState(place.nameEn);
  const [phone, setPhone] = useState(place.phone ?? "");
  const [address, setAddress] = useState(place.address ?? "");
  const [description, setDescription] = useState(place.description ?? "");
  const [distanceLabel, setDistanceLabel] = useState(place.distanceLabel ?? "");
  const [websiteUrl, setWebsiteUrl] = useState(place.websiteUrl ?? "");

  async function save() {
    const res = await fetch(`/api/admin/nearby/${place.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category, nameEn, phone, address, description, distanceLabel, websiteUrl }),
    });
    const data = (await res.json()) as { error?: string };
    onDone(res.ok ? "Updated." : (data.error ?? "Update failed."));
  }

  async function remove() {
    if (!confirm(`Remove ${nameEn}?`)) return;
    const res = await fetch(`/api/admin/nearby/${place.id}`, { method: "DELETE" });
    onDone(res.ok ? "Removed." : "Could not remove.");
  }

  const sectionTitle = nearbySections.find((s) => s.category === category)?.title ?? category;

  return (
    <li className="card card-pad space-y-2 text-sm">
      <p className="text-[10px] font-bold uppercase tracking-wide text-village-gold">{sectionTitle}</p>
      <NearbyPlaceFields
        category={category}
        setCategory={setCategory}
        nameEn={nameEn}
        setNameEn={setNameEn}
        phone={phone}
        setPhone={setPhone}
        address={address}
        setAddress={setAddress}
        description={description}
        setDescription={setDescription}
        distanceLabel={distanceLabel}
        setDistanceLabel={setDistanceLabel}
        websiteUrl={websiteUrl}
        setWebsiteUrl={setWebsiteUrl}
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary py-2 text-xs" onClick={save}>
          Save
        </button>
        <button type="button" className="btn-ghost py-2 text-xs text-red-800" onClick={remove}>
          Delete
        </button>
      </div>
    </li>
  );
}

function NearbyPlaceFields(props: {
  category: NearbyCategory;
  setCategory: (c: NearbyCategory) => void;
  nameEn: string;
  setNameEn: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  address: string;
  setAddress: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  distanceLabel: string;
  setDistanceLabel: (v: string) => void;
  websiteUrl: string;
  setWebsiteUrl: (v: string) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <select
        className="input-field"
        value={props.category}
        onChange={(e) => props.setCategory(e.target.value as NearbyCategory)}
      >
        {nearbySections.map((s) => (
          <option key={s.category} value={s.category}>
            {s.title}
          </option>
        ))}
      </select>
      <input className="input-field" value={props.nameEn} onChange={(e) => props.setNameEn(e.target.value)} />
      <input className="input-field" placeholder="Phone" value={props.phone} onChange={(e) => props.setPhone(e.target.value)} />
      <input
        className="input-field"
        placeholder="Distance"
        value={props.distanceLabel}
        onChange={(e) => props.setDistanceLabel(e.target.value)}
      />
      <input
        className="input-field sm:col-span-2"
        placeholder="Address"
        value={props.address}
        onChange={(e) => props.setAddress(e.target.value)}
      />
      <textarea
        className="input-field sm:col-span-2"
        rows={2}
        value={props.description}
        onChange={(e) => props.setDescription(e.target.value)}
      />
      <input
        className="input-field sm:col-span-2"
        placeholder="Website"
        value={props.websiteUrl}
        onChange={(e) => props.setWebsiteUrl(e.target.value)}
      />
    </div>
  );
}