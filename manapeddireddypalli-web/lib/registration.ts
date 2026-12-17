import type { CountUnit, RegistrationStatus } from "@prisma/client";
import { prisma } from "@/lib/db";

export async function getEventCounts(eventId: string) {
  const grouped = await prisma.registration.groupBy({
    by: ["status"],
    where: {
      eventId,
      status: { in: ["pending", "approved", "rejected", "withdrawn"] },
    },
    _count: true,
  });

  let pendingCount = 0;
  let approvedCount = 0;
  for (const row of grouped) {
    if (row.status === "pending") pendingCount = row._count;
    if (row.status === "approved") approvedCount = row._count;
  }
  const registeredCount = pendingCount + approvedCount;

  return { registeredCount, pendingCount, approvedCount };
}

export function unitLabel(unit: CountUnit, count: number): string {
  if (unit === "teams") return count === 1 ? "team" : "teams";
  if (unit === "pairs") return count === 1 ? "team" : "teams";
  return count === 1 ? "person" : "people";
}

export function isRegistrationOpen(closesAt: Date, opensAt?: Date | null): boolean {
  const now = new Date();
  if (opensAt && now < opensAt) return false;
  return now <= closesAt;
}

export function statusLabel(status: RegistrationStatus): string {
  switch (status) {
    case "pending":
      return "Registered — under verification";
    case "approved":
      return "Registered — confirmed";
    case "rejected":
      return "Not registered";
    case "withdrawn":
      return "Withdrawn";
    default:
      return status;
  }
}