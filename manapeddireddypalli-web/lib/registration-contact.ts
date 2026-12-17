import { parseRegistrationPayload } from "@/components/RegistrationPayloadView";

type Submitter = { name?: string | null; nickname?: string | null; phone?: string | null } | null;

/** Best phone + display name to text after approval (form payload, then account). */
export function registrationNotifyContact(
  schemaKey: string,
  payloadJson: string,
  submittedBy: Submitter,
): { phone: string | null; name: string } {
  const p = parseRegistrationPayload(schemaKey, payloadJson);
  const accountName = submittedBy?.nickname ?? submittedBy?.name ?? "there";

  if (p.kind === "rangoli_pair") {
    return {
      phone: (p.member1.phone || submittedBy?.phone) ?? null,
      name: p.member1.name || accountName,
    };
  }
  if (p.kind === "lottery_person" || p.kind === "lottery_interest") {
    return { phone: (p.phone || submittedBy?.phone) ?? null, name: p.name || accountName };
  }
  if (p.kind === "cricket_interest") {
    return { phone: (p.phone || submittedBy?.phone) ?? null, name: p.contactName || accountName };
  }
  if (p.kind === "cricket_team12" && p.players[0]) {
    return {
      phone: (p.players[0].phone || submittedBy?.phone) ?? null,
      name: p.teamName || accountName,
    };
  }

  return { phone: submittedBy?.phone ?? null, name: accountName };
}