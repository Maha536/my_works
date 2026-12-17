"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PhotoUrlField } from "@/components/admin/PhotoUrlField";
import { officeRoleLabels } from "@/lib/panchayat";
import type { LocalOfficial, PanchayatOfficeMember, PanchayatOfficeRole } from "@prisma/client";

type OfficeRow = PanchayatOfficeMember;
type LocalRow = LocalOfficial;

const officeRoles = Object.keys(officeRoleLabels) as PanchayatOfficeRole[];

export function AdminPanchayatClient({
  office,
  local,
}: {
  office: OfficeRow[];
  local: LocalRow[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const refresh = (text: string) => {
    setMsg(text);
    router.refresh();
  };

  return (
    <div className="space-y-10">
      {msg ? <p className="text-sm text-village-navy/70">{msg}</p> : null}

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-village-navy">Panchayat office members</h2>
        <AddOfficeForm onDone={refresh} />
        <ul className="space-y-3">
          {office.map((row) => (
            <OfficeEditCard key={row.id} row={row} onDone={refresh} />
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-village-navy">Local — Sarpanch & ward members</h2>
        <AddLocalForm onDone={refresh} />
        <ul className="space-y-3">
          {local.map((row) => (
            <LocalEditCard key={row.id} row={row} onDone={refresh} />
          ))}
        </ul>
      </section>
    </div>
  );
}

function AddOfficeForm({ onDone }: { onDone: (m: string) => void }) {
  const [nameEn, setNameEn] = useState("");
  const [nameTe, setNameTe] = useState("");
  const [role, setRole] = useState<PanchayatOfficeRole>("SECRETARY");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/panchayat/office", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nameEn, nameTe: nameTe || undefined, role, phone: phone || undefined, email, photoUrl: photoUrl || undefined }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      onDone(data.error ?? "Could not add.");
      return;
    }
    onDone(`Added ${nameEn} (${officeRoleLabels[role]}).`);
    setNameEn("");
    setNameTe("");
    setPhone("");
    setEmail("");
    setPhotoUrl("");
  }

  return (
    <form onSubmit={submit} className="card card-pad space-y-3 border-village-gold/25">
      <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Add office member</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="input-field" placeholder="Name (English)" value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
        <input className="input-field font-te" placeholder="Name (Telugu)" value={nameTe} onChange={(e) => setNameTe(e.target.value)} />
        <label className="text-sm sm:col-span-2">
          Role
          <select className="input-field mt-1" value={role} onChange={(e) => setRole(e.target.value as PanchayatOfficeRole)}>
            {officeRoles.map((r) => (
              <option key={r} value={r}>
                {officeRoleLabels[r]}
              </option>
            ))}
          </select>
        </label>
        <input className="input-field" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className="input-field" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <PhotoUrlField value={photoUrl} onChange={setPhotoUrl} folder="people" />
      <button type="submit" className="btn-primary">
        Add to /panchayat
      </button>
    </form>
  );
}

function OfficeEditCard({ row, onDone }: { row: OfficeRow; onDone: (m: string) => void }) {
  const [nameEn, setNameEn] = useState(row.nameEn);
  const [nameTe, setNameTe] = useState(row.nameTe ?? "");
  const [role, setRole] = useState(row.role);
  const [phone, setPhone] = useState(row.phone ?? "");
  const [email, setEmail] = useState(row.email ?? "");
  const [photoUrl, setPhotoUrl] = useState(row.photoUrl ?? "");

  async function save() {
    const res = await fetch(`/api/admin/panchayat/office/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nameEn, nameTe, role, phone, email, photoUrl }),
    });
    const data = (await res.json()) as { error?: string };
    onDone(res.ok ? "Office member updated." : (data.error ?? "Update failed."));
  }

  async function remove() {
    if (!confirm(`Remove ${nameEn}?`)) return;
    const res = await fetch(`/api/admin/panchayat/office/${row.id}`, { method: "DELETE" });
    onDone(res.ok ? "Removed." : "Could not remove.");
  }

  return (
    <li className="card card-pad space-y-2 text-sm">
      <div className="grid gap-2 sm:grid-cols-2">
        <input className="input-field" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
        <input className="input-field font-te" placeholder="Telugu name" value={nameTe} onChange={(e) => setNameTe(e.target.value)} />
        <select className="input-field" value={role} onChange={(e) => setRole(e.target.value as PanchayatOfficeRole)}>
          {officeRoles.map((r) => (
            <option key={r} value={r}>
              {officeRoleLabels[r]}
            </option>
          ))}
        </select>
        <input className="input-field" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className="input-field" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <PhotoUrlField value={photoUrl} onChange={setPhotoUrl} folder="people" />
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

function AddLocalForm({ onDone }: { onDone: (m: string) => void }) {
  const [role, setRole] = useState<"SARPANCH" | "WARD_MEMBER">("SARPANCH");
  const [wardNumber, setWardNumber] = useState("1");
  const [nameEn, setNameEn] = useState("");
  const [nameTe, setNameTe] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/panchayat/local", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role,
        wardNumber: role === "WARD_MEMBER" ? Number(wardNumber) : undefined,
        nameEn,
        nameTe: nameTe || undefined,
        phone: phone || undefined,
        email,
        photoUrl: photoUrl || undefined,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      onDone(data.error ?? "Could not add.");
      return;
    }
    onDone(`Added ${nameEn}.`);
    setNameEn("");
    setNameTe("");
    setPhone("");
    setEmail("");
    setPhotoUrl("");
  }

  return (
    <form onSubmit={submit} className="card card-pad space-y-3 border-village-gold/25">
      <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Add Sarpanch or ward member</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          Role
          <select
            className="input-field mt-1"
            value={role}
            onChange={(e) => setRole(e.target.value as "SARPANCH" | "WARD_MEMBER")}
          >
            <option value="SARPANCH">Sarpanch</option>
            <option value="WARD_MEMBER">Ward member</option>
          </select>
        </label>
        {role === "WARD_MEMBER" ? (
          <label className="text-sm">
            Ward (1–10)
            <select className="input-field mt-1" value={wardNumber} onChange={(e) => setWardNumber(e.target.value)}>
              {Array.from({ length: 10 }, (_, i) => String(i + 1)).map((w) => (
                <option key={w} value={w}>
                  Ward {w}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span />
        )}
        <input className="input-field" placeholder="Name (English)" value={nameEn} onChange={(e) => setNameEn(e.target.value)} required />
        <input className="input-field font-te" placeholder="Name (Telugu)" value={nameTe} onChange={(e) => setNameTe(e.target.value)} />
        <input className="input-field" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className="input-field" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <PhotoUrlField value={photoUrl} onChange={setPhotoUrl} folder="people" />
      <button type="submit" className="btn-primary">
        Add to /panchayat
      </button>
    </form>
  );
}

function LocalEditCard({ row, onDone }: { row: LocalRow; onDone: (m: string) => void }) {
  const [role, setRole] = useState(row.role);
  const [wardNumber, setWardNumber] = useState(String(row.wardNumber ?? 1));
  const [nameEn, setNameEn] = useState(row.nameEn);
  const [nameTe, setNameTe] = useState(row.nameTe ?? "");
  const [phone, setPhone] = useState(row.phone ?? "");
  const [email, setEmail] = useState(row.email ?? "");
  const [photoUrl, setPhotoUrl] = useState(row.photoUrl ?? "");

  async function save() {
    const res = await fetch(`/api/admin/panchayat/local/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        role,
        wardNumber: role === "WARD_MEMBER" ? Number(wardNumber) : undefined,
        nameEn,
        nameTe,
        phone,
        email,
        photoUrl,
      }),
    });
    const data = (await res.json()) as { error?: string };
    onDone(res.ok ? "Local official updated." : (data.error ?? "Update failed."));
  }

  async function remove() {
    if (!confirm(`Remove ${nameEn}?`)) return;
    const res = await fetch(`/api/admin/panchayat/local/${row.id}`, { method: "DELETE" });
    onDone(res.ok ? "Removed." : "Could not remove.");
  }

  return (
    <li className="card card-pad space-y-2 text-sm">
      <div className="grid gap-2 sm:grid-cols-2">
        <select className="input-field" value={role} onChange={(e) => setRole(e.target.value as LocalRow["role"])}>
          <option value="SARPANCH">Sarpanch</option>
          <option value="WARD_MEMBER">Ward member</option>
        </select>
        {role === "WARD_MEMBER" ? (
          <select className="input-field" value={wardNumber} onChange={(e) => setWardNumber(e.target.value)}>
            {Array.from({ length: 10 }, (_, i) => String(i + 1)).map((w) => (
              <option key={w} value={w}>
                Ward {w}
              </option>
            ))}
          </select>
        ) : (
          <span className="self-center text-village-navy/50">Highest local role</span>
        )}
        <input className="input-field" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
        <input className="input-field font-te" placeholder="Telugu name" value={nameTe} onChange={(e) => setNameTe(e.target.value)} />
        <input className="input-field" placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <input className="input-field" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <PhotoUrlField value={photoUrl} onChange={setPhotoUrl} folder="people" />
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