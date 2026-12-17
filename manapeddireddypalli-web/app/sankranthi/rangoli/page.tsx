"use client";

import Link from "next/link";
import { useState } from "react";
import { FormPage } from "@/components/FormPage";

export default function RangoliRegisterPage() {
  const [m1Name, setM1Name] = useState("");
  const [m1Phone, setM1Phone] = useState("");
  const [m2Name, setM2Name] = useState("");
  const [m2Phone, setM2Phone] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const res = await fetch("/api/registrations/rangoli", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        member1: { name: m1Name, phone: m1Phone },
        member2: { name: m2Name, phone: m2Phone },
      }),
    });
    setLoading(false);
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error === "Complete your profile first" ? "Complete profile first." : "Registration failed.");
      return;
    }
    setMessage("Registered — under verification. You will be notified when approved.");
  }

  return (
    <FormPage
      backHref="/sankranthi"
      backLabel="Sankranthi Sambaralu"
      title="Rangoli team"
      titleTe="రంగోలి — జత (2)"
      description="Register a pair of two members. A manager will verify before confirmation."
    >
      <form onSubmit={submit} className="space-y-5">
        <Fieldset legend="Member 1">
          <input className="input-field" placeholder="Name" value={m1Name} onChange={(e) => setM1Name(e.target.value)} required />
          <input className="input-field mt-2" placeholder="Phone (+91 …)" value={m1Phone} onChange={(e) => setM1Phone(e.target.value)} required />
        </Fieldset>
        <Fieldset legend="Member 2">
          <input className="input-field" placeholder="Name" value={m2Name} onChange={(e) => setM2Name(e.target.value)} required />
          <input className="input-field mt-2" placeholder="Phone (+91 …)" value={m2Phone} onChange={(e) => setM2Phone(e.target.value)} required />
        </Fieldset>
        <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
          {loading ? "Submitting…" : "Submit for approval"}
        </button>
      </form>
      {message ? <p className="mt-4 text-sm text-village-forest">{message}</p> : null}
      <p className="mt-4 text-sm text-village-navy/50">
        <Link className="font-medium text-village-navy underline" href="/login">
          Sign in
        </Link>{" "}
        and complete your profile first.
      </p>
    </FormPage>
  );
}

function Fieldset({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-xl border border-village-cream-dark bg-village-cream/25 p-4">
      <legend className="px-1 text-sm font-semibold text-village-navy">{legend}</legend>
      {children}
    </fieldset>
  );
}