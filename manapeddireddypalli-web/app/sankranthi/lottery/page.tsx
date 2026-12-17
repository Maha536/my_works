"use client";

import { useState } from "react";
import { FormPage } from "@/components/FormPage";

const localities = [
  { value: "peddireddypalle", label: "Peddireddypalle" },
  { value: "brahmanapalle", label: "Brahmanapalle" },
  { value: "kothapalli", label: "Kothapalli" },
] as const;

export default function LotteryInterestPage() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [locality, setLocality] = useState<(typeof localities)[number]["value"]>("peddireddypalle");
  const [ticketNumber, setTicketNumber] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const res = await fetch("/api/registrations/lottery/interest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        phone,
        locality,
        ticketNumber: ticketNumber.trim() || undefined,
        note: note || undefined,
      }),
    });
    setLoading(false);
    const data = await res.json();
    if (!res.ok) {
      setMessage(
        data.error === "Complete your profile first"
          ? "Complete profile first."
          : typeof data.error === "string"
            ? data.error
            : "Could not submit interest.",
      );
      return;
    }
    setMessage("Interest registered. A volunteer will call you on this number.");
  }

  return (
    <FormPage
      backHref="/sankranthi"
      backLabel="Sankranthi Sambaralu"
      title="Lottery interest"
      titleTe="లాటరీ"
      description="Volunteers will contact you by phone to confirm. Use +country code if abroad."
    >
      <form onSubmit={submit} className="space-y-4">
        <input className="input-field" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className="input-field" placeholder="Phone (+91 … or international)" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <label className="block text-sm font-medium text-village-navy">
          Locality
          <select
            className="input-field mt-1"
            value={locality}
            onChange={(e) => setLocality(e.target.value as typeof locality)}
          >
            {localities.map((l) => (
              <option key={l.value} value={l.value}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
        <input
          className="input-field"
          placeholder="Lottery ticket number (if you already have one)"
          value={ticketNumber}
          onChange={(e) => setTicketNumber(e.target.value)}
        />
        <textarea className="input-field" placeholder="Optional note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
          {loading ? "Submitting…" : "Show Interest"}
        </button>
      </form>
      {message ? <p className="mt-4 text-sm text-village-forest">{message}</p> : null}
    </FormPage>
  );
}