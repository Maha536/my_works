"use client";

import { useState } from "react";
import { FormPage } from "@/components/FormPage";

export default function AdminCricketPage() {
  const [teamName, setTeamName] = useState("");
  const [players, setPlayers] = useState(
    Array.from({ length: 12 }, () => ({ name: "", phone: "" })),
  );
  const [message, setMessage] = useState<string | null>(null);

  function updatePlayer(index: number, field: "name" | "phone", value: string) {
    setPlayers((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/cricket", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamName, players }),
    });
    setMessage(res.ok ? "Team saved (audit logged)." : "Failed — sign in as admin.");
  }

  return (
    <FormPage
      backHref="/admin"
      backLabel="Admin"
      title="Cricket — official team"
      description="Register all 12 players for the published tournament list."
    >
      <form onSubmit={submit} className="space-y-4">
        <input
          className="input-field"
          placeholder="Team name"
          value={teamName}
          onChange={(e) => setTeamName(e.target.value)}
          required
        />
        <ol className="space-y-2">
          {players.map((p, i) => (
            <li key={i} className="grid grid-cols-2 gap-2">
              <input
                className="input-field text-sm"
                placeholder={`Player ${i + 1} name`}
                value={p.name}
                onChange={(e) => updatePlayer(i, "name", e.target.value)}
                required
              />
              <input
                className="input-field text-sm"
                placeholder="Phone"
                value={p.phone}
                onChange={(e) => updatePlayer(i, "phone", e.target.value)}
                required
              />
            </li>
          ))}
        </ol>
        <button type="submit" className="btn-primary w-full">
          Save team
        </button>
      </form>
      {message ? <p className="mt-3 text-sm text-village-navy/70">{message}</p> : null}
    </FormPage>
  );
}