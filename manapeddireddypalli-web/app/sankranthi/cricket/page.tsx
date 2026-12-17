"use client";

import { useState } from "react";
import { FormPage } from "@/components/FormPage";

export default function CricketInterestPage() {
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [teamName, setTeamName] = useState("");
  const [note, setNote] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const res = await fetch("/api/registrations/cricket/interest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contactName,
        phone,
        teamName: teamName || undefined,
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
    setMessage("Interest registered. Organisers will call you to form your team of 12.");
  }

  return (
    <FormPage
      backHref="/sankranthi"
      backLabel="Sankranthi Sambaralu"
      title="Cricket interest"
      titleTe="క్రికెట్"
      description="Share a contact number. Organisers will call to collect full team details (12 players)."
    >
      <form onSubmit={submit} className="space-y-4">
        <input className="input-field" placeholder="Your name (team contact)" value={contactName} onChange={(e) => setContactName(e.target.value)} required />
        <input className="input-field" placeholder="Phone (+91 … or international)" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <input className="input-field" placeholder="Proposed team name (optional)" value={teamName} onChange={(e) => setTeamName(e.target.value)} />
        <textarea className="input-field" placeholder="Optional note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
          {loading ? "Submitting…" : "Show Interest"}
        </button>
      </form>
      {message ? <p className="mt-4 text-sm text-village-forest">{message}</p> : null}
    </FormPage>
  );
}