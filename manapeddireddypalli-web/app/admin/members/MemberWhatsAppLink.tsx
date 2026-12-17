"use client";

import { birthdayGreetingMessage, whatsAppDeepLink } from "@/lib/whatsapp";

export function MemberWhatsAppLink({
  phone,
  name,
  siteUrl,
}: {
  phone: string | null;
  name: string;
  siteUrl: string;
}) {
  if (!phone) return <span className="text-village-navy/35">—</span>;

  const href = whatsAppDeepLink(phone, birthdayGreetingMessage({ name, siteUrl }));
  if (!href) return <span className="text-village-navy/35">Invalid phone</span>;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-xs font-semibold text-village-gold hover:text-village-navy"
    >
      WhatsApp
    </a>
  );
}