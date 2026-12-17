"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormPage } from "@/components/FormPage";

const localities = [
  { value: "peddireddypalle", label: "Peddireddypalle" },
  { value: "brahmanapalle", label: "Brahmanapalle" },
  { value: "kothapalli", label: "Kothapalli" },
] as const;

export default function AdminLotteryPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [locality, setLocality] = useState<(typeof localities)[number]["value"]>("peddireddypalle");
  const [ticketNumber, setTicketNumber] = useState("");
  const [addressDetail, setAddressDetail] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/lottery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, ticketNumber, locality, addressDetail }),
    });
    if (res.ok) {
      setMessage("Saved (audit logged).");
      setName("");
      setPhone("");
      setTicketNumber("");
      router.refresh();
    } else {
      setMessage("Failed — sign in as admin.");
    }
  }

  return (
    <FormPage
      backHref="/admin"
      backLabel="Admin"
      title="Lottery — official entry"
      description="Adds a confirmed name to the published list. Member interest submissions are approved separately."
    >
      <form onSubmit={submit} className="space-y-3">
        <input className="input-field" placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input className="input-field" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} required />
        <input
          className="input-field"
          placeholder="Lottery ticket number"
          value={ticketNumber}
          onChange={(e) => setTicketNumber(e.target.value)}
          required
        />
        <select className="input-field" value={locality} onChange={(e) => setLocality(e.target.value as typeof locality)}>
          {localities.map((l) => (
            <option key={l.value} value={l.value}>
              {l.label}
            </option>
          ))}
        </select>
        <input className="input-field" placeholder="Address detail (optional)" value={addressDetail} onChange={(e) => setAddressDetail(e.target.value)} />
        <button type="submit" className="btn-primary w-full">
          Save entry
        </button>
      </form>
      {message ? <p className="mt-3 text-sm text-village-navy/70">{message}</p> : null}
    </FormPage>
  );
}