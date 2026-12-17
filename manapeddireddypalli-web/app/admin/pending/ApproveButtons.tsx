"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  registrationApprovedMessage,
  registrationRejectedMessage,
  whatsAppDeepLink,
} from "@/lib/whatsapp";

type Props = {
  registrationId: string;
  eventName: string;
  memberName: string;
  notifyPhone: string | null;
  siteUrl: string;
};

export function ApproveButtons({ registrationId, eventName, memberName, notifyPhone, siteUrl }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [openWhatsAppOnApprove, setOpenWhatsAppOnApprove] = useState(true);

  const approveWa = useMemo(
    () =>
      notifyPhone
        ? whatsAppDeepLink(
            notifyPhone,
            registrationApprovedMessage({ name: memberName, eventName, siteUrl }),
          )
        : null,
    [notifyPhone, memberName, eventName, siteUrl],
  );

  const rejectWa = useMemo(
    () =>
      notifyPhone
        ? whatsAppDeepLink(
            notifyPhone,
            registrationRejectedMessage({ name: memberName, eventName, siteUrl }),
          )
        : null,
    [notifyPhone, memberName, eventName, siteUrl],
  );

  async function review(action: "approve" | "reject") {
    setLoading(true);
    const res = await fetch(`/api/admin/registrations/${registrationId}/review`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setLoading(false);
    if (res.ok) {
      if (action === "approve" && openWhatsAppOnApprove && approveWa) {
        window.open(approveWa, "_blank", "noopener,noreferrer");
      }
      router.refresh();
    }
  }

  return (
    <div className="mt-3 space-y-3">
      {notifyPhone ? (
        <div className="flex flex-wrap items-center gap-2">
          {approveWa ? (
            <a
              href={approveWa}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary py-2 text-xs sm:text-sm"
            >
              WhatsApp — approval text
            </a>
          ) : null}
          {rejectWa ? (
            <a
              href={rejectWa}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost py-2 text-xs text-village-navy/60 sm:text-sm"
            >
              WhatsApp — rejection text
            </a>
          ) : null}
          <label className="flex items-center gap-2 text-xs text-village-navy/60">
            <input
              type="checkbox"
              checked={openWhatsAppOnApprove}
              onChange={(e) => setOpenWhatsAppOnApprove(e.target.checked)}
            />
            Open WhatsApp after Approve
          </label>
        </div>
      ) : (
        <p className="text-xs text-village-navy/50">No phone on file — notify member in person or by email.</p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={() => review("approve")}
          className="btn-primary bg-village-forest hover:bg-village-forest/90"
        >
          Approve
        </button>
        <button type="button" disabled={loading} onClick={() => review("reject")} className="btn-secondary">
          Reject
        </button>
      </div>
    </div>
  );
}