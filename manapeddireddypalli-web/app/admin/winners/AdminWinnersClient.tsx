"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PhotoUrlField } from "@/components/admin/PhotoUrlField";
import { rankLabel, winnerCategories } from "@/lib/winners";
import type { EditionWinner, WinnerCategory } from "@prisma/client";

export function AdminWinnersClient({ winners }: { winners: EditionWinner[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = (text: string) => {
    setMsg(text);
    router.refresh();
  };

  return (
    <div className="space-y-8">
      {msg ? <p className="text-sm text-village-navy/70">{msg}</p> : null}
      <p className="text-sm text-village-navy/65">
        Add winners for Rangoli, Lottery, and Cricket separately. Check <strong>Publish</strong> when ready
        — they appear on <a className="font-medium text-village-navy underline" href="/sankranthi/winners">/sankranthi/winners</a>.
      </p>
      <AddWinnerForm onDone={refresh} />
      {winnerCategories.map((cat) => {
        const rows = winners.filter((w) => w.category === cat.category);
        return (
          <section key={cat.category} className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-village-navy">
              {cat.title}{" "}
              <span className="font-te text-sm font-normal text-village-navy/55">{cat.titleTe}</span>
            </h2>
            {rows.length === 0 ? (
              <p className="text-sm text-village-navy/50">No rows yet.</p>
            ) : (
              <ul className="space-y-3">
                {rows.map((w) => (
                  <WinnerEditRow key={w.id} winner={w} onDone={refresh} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function AddWinnerForm({ onDone }: { onDone: (m: string) => void }) {
  const [category, setCategory] = useState<WinnerCategory>("RANGOLI");
  const [rank, setRank] = useState("1");
  const [nameEn, setNameEn] = useState("");
  const [nameTe, setNameTe] = useState("");
  const [prize, setPrize] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [note, setNote] = useState("");
  const [publish, setPublish] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/winners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category,
        rank: Number(rank),
        nameEn,
        nameTe: nameTe || undefined,
        prize: prize || undefined,
        photoUrl: photoUrl || undefined,
        note: note || undefined,
        published: publish,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      onDone(data.error ?? "Could not add winner.");
      return;
    }
    onDone(publish ? `Announced ${nameEn} on the public winners page.` : `Saved ${nameEn} (draft).`);
    setNameEn("");
    setNameTe("");
    setPrize("");
    setPhotoUrl("");
    setNote("");
  }

  return (
    <form onSubmit={submit} className="card card-pad space-y-3 border-village-gold/25">
      <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Add winner</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Competition
          <select
            className="input-field mt-1"
            value={category}
            onChange={(e) => setCategory(e.target.value as WinnerCategory)}
          >
            {winnerCategories.map((c) => (
              <option key={c.category} value={c.category}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          Rank (1 = first)
          <input className="input-field mt-1" type="number" min={1} max={99} value={rank} onChange={(e) => setRank(e.target.value)} />
        </label>
        <input className="input-field" placeholder="Winner name (English)" value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
        <input className="input-field font-te" placeholder="Telugu name" value={nameTe} onChange={(e) => setNameTe(e.target.value)} />
        <input className="input-field sm:col-span-2" placeholder="Prize (e.g. ₹5,000 · bicycle)" value={prize} onChange={(e) => setPrize(e.target.value)} />
        <textarea className="input-field sm:col-span-2" rows={2} placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
      <PhotoUrlField value={photoUrl} onChange={setPhotoUrl} folder="winners" />
      <label className="flex items-center gap-2 text-sm text-village-navy/80">
        <input type="checkbox" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
        Publish on public winners page
      </label>
      <button type="submit" className="btn-primary">
        Save winner
      </button>
    </form>
  );
}

function WinnerEditRow({ winner, onDone }: { winner: EditionWinner; onDone: (m: string) => void }) {
  const [nameEn, setNameEn] = useState(winner.nameEn);
  const [rank, setRank] = useState(String(winner.rank));
  const [prize, setPrize] = useState(winner.prize ?? "");
  const [photoUrl, setPhotoUrl] = useState(winner.photoUrl ?? "");
  const [published, setPublished] = useState(winner.published);

  async function save() {
    const res = await fetch(`/api/admin/winners/${winner.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: winner.category,
        rank: Number(rank),
        nameEn,
        prize,
        photoUrl,
        published,
      }),
    });
    const data = (await res.json()) as { error?: string };
    onDone(res.ok ? "Updated." : (data.error ?? "Update failed."));
  }

  async function remove() {
    if (!confirm(`Remove ${nameEn}?`)) return;
    const res = await fetch(`/api/admin/winners/${winner.id}`, { method: "DELETE" });
    onDone(res.ok ? "Removed." : "Could not remove.");
  }

  return (
    <li className="card card-pad space-y-2 text-sm">
      <p className="text-xs font-bold uppercase text-village-gold">
        {rankLabel(winner.rank)} · {winner.category}
        {published ? " · live" : " · draft"}
      </p>
      <WinnerFields nameEn={nameEn} setNameEn={setNameEn} rank={rank} setRank={setRank} prize={prize} setPrize={setPrize} />
      <PhotoUrlField value={photoUrl} onChange={setPhotoUrl} folder="winners" />
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
        Published
      </label>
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

function WinnerFields(props: {
  nameEn: string;
  setNameEn: (v: string) => void;
  rank: string;
  setRank: (v: string) => void;
  prize: string;
  setPrize: (v: string) => void;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      <input className="input-field sm:col-span-2" value={props.nameEn} onChange={(e) => props.setNameEn(e.target.value)} />
      <input className="input-field" type="number" min={1} value={props.rank} onChange={(e) => props.setRank(e.target.value)} />
      <input className="input-field sm:col-span-3" placeholder="Prize" value={props.prize} onChange={(e) => props.setPrize(e.target.value)} />
    </div>
  );
}