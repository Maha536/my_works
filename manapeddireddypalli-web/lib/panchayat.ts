import type { LocalOfficial, PanchayatOfficeMember, PanchayatOfficeRole } from "@prisma/client";

export const officeRoleLabels: Record<PanchayatOfficeRole, string> = {
  SECRETARY: "Secretary",
  VRO: "VRO",
  VRA: "VRA",
  WELFARE_ASSOCIATE: "Welfare Associate",
  RBK: "RBK Person",
  OTHER: "Office staff",
};

/** Display order: Secretary → VRO → VRA → other roles */
const officeRoleRank: Record<PanchayatOfficeRole, number> = {
  SECRETARY: 10,
  VRO: 20,
  VRA: 30,
  WELFARE_ASSOCIATE: 40,
  RBK: 50,
  OTHER: 60,
};

export function defaultSortOrderForOfficeRole(role: PanchayatOfficeRole): number {
  return officeRoleRank[role];
}

export function sortOfficeMembers<T extends Pick<PanchayatOfficeMember, "role" | "sortOrder" | "nameEn">>(
  rows: T[],
): T[] {
  return [...rows].sort((a, b) => {
    const ra = a.sortOrder || defaultSortOrderForOfficeRole(a.role);
    const rb = b.sortOrder || defaultSortOrderForOfficeRole(b.role);
    if (ra !== rb) return ra - rb;
    return a.nameEn.localeCompare(b.nameEn);
  });
}

export function sortLocalOfficials<
  T extends Pick<LocalOfficial, "role" | "wardNumber" | "nameEn">,
>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    if (a.role === "SARPANCH" && b.role !== "SARPANCH") return -1;
    if (b.role === "SARPANCH" && a.role !== "SARPANCH") return 1;
    const wa = a.wardNumber ?? 999;
    const wb = b.wardNumber ?? 999;
    if (wa !== wb) return wa - wb;
    return a.nameEn.localeCompare(b.nameEn);
  });
}

export function localOfficialTitle(
  role: LocalOfficial["role"],
  wardNumber: number | null,
): string {
  if (role === "SARPANCH") return "Sarpanch";
  return wardNumber != null ? `Ward ${wardNumber} member` : "Ward member";
}