"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormPage } from "@/components/FormPage";

export default function CompleteProfilePage() {
  const router = useRouter();
  const [phone, setPhone] = useState("");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, nickname }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(typeof data.error === "string" ? data.error : "Could not save profile");
      return;
    }
    router.push("/sankranthi");
    router.refresh();
  }

  return (
    <FormPage
      backHref="/"
      backLabel="Home"
      title="Your profile"
      titleTe="మొబైల్ మరియు ముద్దుపేరు"
      description="We use your phone so volunteers can call you about lottery and cricket. International numbers are welcome."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block text-sm font-medium">
          Phone (India or international)
          <input
            className="input-field mt-1"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            inputMode="tel"
            required
          />
        </label>
        <label className="block text-sm font-medium">
          Nickname
          <input className="input-field mt-1" value={nickname} onChange={(e) => setNickname(e.target.value)} required />
        </label>
        {error ? <p className="text-sm text-red-600">{error}</p> : null}
        <button type="submit" disabled={loading} className="btn-primary w-full disabled:opacity-60">
          {loading ? "Saving…" : "Continue"}
        </button>
      </form>
    </FormPage>
  );
}