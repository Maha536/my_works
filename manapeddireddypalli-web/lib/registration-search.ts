import type { User } from "@prisma/client";

type RegLike = {
  payload: string;
  payloadSchemaKey: string;
  submittedBy: Pick<User, "name" | "nickname" | "phone" | "email"> | null;
};

function norm(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "");
}

export function registrationMatchesQuery(reg: RegLike, query: string): boolean {
  const raw = query.trim();
  if (!raw) return true;

  const q = raw.toLowerCase();
  const qCompact = norm(raw);
  const parts: string[] = [];

  const u = reg.submittedBy;
  if (u?.name) parts.push(u.name);
  if (u?.nickname) parts.push(u.nickname);
  if (u?.email) parts.push(u.email);
  if (u?.phone) {
    parts.push(u.phone);
    parts.push(norm(u.phone));
  }

  parts.push(reg.payload);

  try {
    const data = JSON.parse(reg.payload) as Record<string, unknown>;
    collectStrings(data, parts);
  } catch {
    /* ignore */
  }

  return parts.some((p) => {
    const lower = p.toLowerCase();
    return lower.includes(q) || norm(p).includes(qCompact);
  });
}

function collectStrings(obj: unknown, out: string[]): void {
  if (obj == null) return;
  if (typeof obj === "string" || typeof obj === "number") {
    out.push(String(obj));
    return;
  }
  if (Array.isArray(obj)) {
    for (const item of obj) collectStrings(item, out);
    return;
  }
  if (typeof obj === "object") {
    for (const v of Object.values(obj as Record<string, unknown>)) {
      collectStrings(v, out);
    }
  }
}