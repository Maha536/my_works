import { formatDateTimeIST } from "@/lib/datetime";
import { formatPhoneDisplay } from "@/lib/phone";
import type { Registration, User } from "@prisma/client";

type Submitter = Pick<User, "name" | "email" | "phone" | "nickname" | "role"> | null;

type Props = {
  submittedBy: Submitter;
  createdAt: Date;
  status: Registration["status"];
  reviewedBy?: Submitter;
  reviewedAt?: Date | null;
  rejectionReason?: string | null;
};

export function RegistrationSubmitterMeta({
  submittedBy,
  createdAt,
  status,
  reviewedBy,
  reviewedAt,
  rejectionReason,
}: Props) {
  return (
    <div className="mt-3 space-y-2 rounded-xl border border-village-navy/10 bg-village-cream/40 p-3 text-sm">
      <MetaRow label="Submitted at" value={formatDateTimeIST(createdAt)} />
      <MetaRow label="Submitted by" value={displayUser(submittedBy)} />
      {submittedBy?.phone ? (
        <MetaRow label="Account phone" value={formatPhoneDisplay(submittedBy.phone)} />
      ) : null}
      {submittedBy?.email ? <MetaRow label="Account email" value={submittedBy.email} /> : null}
      <MetaRow label="Status" value={status} />
      {reviewedAt ? <MetaRow label="Reviewed at" value={formatDateTimeIST(reviewedAt)} /> : null}
      {reviewedBy ? <MetaRow label="Reviewed by" value={displayUser(reviewedBy)} /> : null}
      {rejectionReason ? <MetaRow label="Rejection reason" value={rejectionReason} /> : null}
    </div>
  );
}

function displayUser(user: Submitter): string {
  if (!user) return "— (no linked account)";
  const parts = [user.nickname ?? user.name, user.email].filter(Boolean);
  if (user.role !== "USER") parts.push(`(${user.role})`);
  return parts.join(" · ") || "—";
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <p className="flex flex-wrap gap-x-2 gap-y-0.5 text-village-navy/75">
      <span className="min-w-[7.5rem] font-semibold text-village-navy/55">{label}</span>
      <span>{value}</span>
    </p>
  );
}