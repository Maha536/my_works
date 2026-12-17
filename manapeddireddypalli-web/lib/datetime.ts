const IST = "Asia/Kolkata";

/** Full date + time in IST for event schedules and admin lists. */
export function formatDateTimeIST(date: Date): string {
  return date.toLocaleString("en-IN", {
    timeZone: IST,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** Event line: "Tue, 13 Jan · 8:30 PM" */
export function formatEventWhen(startsAt: Date | null | undefined): string | null {
  if (!startsAt) return null;
  const datePart = startsAt.toLocaleDateString("en-IN", {
    timeZone: IST,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
  const timePart = startsAt.toLocaleTimeString("en-IN", {
    timeZone: IST,
    hour: "numeric",
    minute: "2-digit",
  });
  return `${datePart} · ${timePart} IST`;
}

/** HTML date + time inputs interpreted as IST wall clock. */
export function parseIstDateTime(dateYmd: string, timeHm: string): Date | null {
  const [y, m, d] = dateYmd.split("-").map(Number);
  const [h, min] = timeHm.split(":").map(Number);
  if (!y || !m || !d || Number.isNaN(h) || Number.isNaN(min)) return null;
  return new Date(Date.UTC(y, m - 1, d, h - 5, min - 30));
}