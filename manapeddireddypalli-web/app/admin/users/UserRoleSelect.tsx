"use client";

import type { Role } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";

const ROLES: Role[] = ["USER", "MANAGER", "ADMIN"];

export function UserRoleSelect({
  userId,
  currentRole,
  disabled,
}: {
  userId: string;
  currentRole: Role;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [role, setRole] = useState<Role>(currentRole);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onChange(next: Role) {
    setRole(next);
    setError(null);
    setSaving(true);
    const res = await fetch(`/api/admin/users/${userId}/role`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: next }),
    });
    setSaving(false);
    const data = await res.json();
    if (!res.ok) {
      setRole(currentRole);
      setError(typeof data.error === "string" ? data.error : "Could not update role");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-1">
      <select
        className="input-field max-w-[8.5rem] py-1.5 text-sm disabled:opacity-60"
        value={role}
        disabled={disabled || saving}
        onChange={(e) => onChange(e.target.value as Role)}
        aria-label="Role"
      >
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
      {saving ? <span className="text-[10px] text-village-navy/50">Saving…</span> : null}
      {error ? <span className="text-[10px] text-red-700">{error}</span> : null}
    </div>
  );
}