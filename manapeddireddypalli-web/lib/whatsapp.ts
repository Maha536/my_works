/** Digits only for wa.me (include country code, no +). */
export function phoneToWhatsAppDigits(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return null;
  if (digits.length === 10 && /^[6-9]/.test(digits)) return `91${digits}`;
  return digits;
}

export function whatsAppDeepLink(phone: string, message: string): string | null {
  const wa = phoneToWhatsAppDigits(phone);
  if (!wa) return null;
  return `https://wa.me/${wa}?text=${encodeURIComponent(message)}`;
}

export function siteBaseUrl(): string {
  const url = process.env.AUTH_URL ?? process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  return url.replace(/\/$/, "");
}

export function registrationApprovedMessage(params: {
  name: string;
  eventName: string;
  siteUrl?: string;
}): string {
  const base = params.siteUrl ?? siteBaseUrl();
  return (
    `Namaste ${params.name}! 🙏\n\n` +
    `Your *${params.eventName}* registration for Mana PeddiReddyPalli Sankranthi is *confirmed*.\n\n` +
    `View details: ${base}/my/registrations\n\n` +
    `— Peddireddipalle organisers`
  );
}

export function registrationRejectedMessage(params: {
  name: string;
  eventName: string;
  siteUrl?: string;
}): string {
  const base = params.siteUrl ?? siteBaseUrl();
  return (
    `Namaste ${params.name},\n\n` +
    `We could not confirm your *${params.eventName}* registration this time. ` +
    `Please contact organisers on ${base}/contact if you have questions.\n\n` +
    `— Peddireddipalle organisers`
  );
}

/** Optional manual birthday / greeting (no automated birthday DB yet). */
export function birthdayGreetingMessage(params: { name: string; siteUrl?: string }): string {
  const base = params.siteUrl ?? siteBaseUrl();
  return (
    `Happy birthday ${params.name}! 🎉\n\n` +
    `Wishing you joy from Mana PeddiReddyPalli family.\n` +
    `${base}\n\n` +
    `— Peddireddipalle organisers`
  );
}