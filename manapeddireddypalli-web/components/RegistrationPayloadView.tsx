import { formatPhoneDisplay } from "@/lib/phone";

type Payload =
  | { kind: "rangoli_pair"; member1: { name: string; phone: string }; member2: { name: string; phone: string }; teamLabel?: string }
  | {
      kind: "lottery_person";
      name: string;
      phone: string;
      ticketNumber?: string;
      locality: string;
      addressDetail?: string;
    }
  | {
      kind: "lottery_interest";
      name: string;
      phone: string;
      locality: string;
      ticketNumber?: string;
      note?: string;
    }
  | { kind: "cricket_team12"; teamName: string; players: { name: string; phone: string }[] }
  | { kind: "cricket_interest"; contactName: string; phone: string; teamName?: string; note?: string }
  | { kind: "unknown"; raw: string };

const localityLabels: Record<string, string> = {
  peddireddypalle: "Peddireddypalle",
  brahmanapalle: "Brahmanapalle",
  kothapalli: "Kothapalli",
};

export function parseRegistrationPayload(schemaKey: string, json: string): Payload {
  try {
    const data = JSON.parse(json) as Record<string, unknown>;
    if (schemaKey === "rangoli_pair") {
      return { kind: "rangoli_pair", ...(data as object) } as Payload;
    }
    if (schemaKey === "lottery_person") {
      return { kind: "lottery_person", ...(data as object) } as Payload;
    }
    if (schemaKey === "lottery_interest") {
      return { kind: "lottery_interest", ...(data as object) } as Payload;
    }
    if (schemaKey === "cricket_team12") {
      return { kind: "cricket_team12", ...(data as object) } as Payload;
    }
    if (schemaKey === "cricket_interest") {
      return { kind: "cricket_interest", ...(data as object) } as Payload;
    }
    return { kind: "unknown", raw: json };
  } catch {
    return { kind: "unknown", raw: json };
  }
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-2 border-b border-village-cream-dark py-2 text-sm last:border-0">
      <span className="text-village-navy/50">{label}</span>
      <span className="font-medium text-village-navy">{value}</span>
    </div>
  );
}

export function RegistrationPayloadView({
  schemaKey,
  payloadJson,
}: {
  schemaKey: string;
  payloadJson: string;
}) {
  const p = parseRegistrationPayload(schemaKey, payloadJson);

  if (p.kind === "rangoli_pair") {
    return (
      <Card title="Rangoli team (2 members)">
        <Row label="Member 1" value={`${p.member1.name} · ${formatPhoneDisplay(p.member1.phone)}`} />
        <Row label="Member 2" value={`${p.member2.name} · ${formatPhoneDisplay(p.member2.phone)}`} />
        {p.teamLabel ? <Row label="Team label" value={p.teamLabel} /> : null}
      </Card>
    );
  }

  if (p.kind === "lottery_person" || p.kind === "lottery_interest") {
    const isInterest = p.kind === "lottery_interest";
    return (
      <Card title={isInterest ? "Lottery — interest" : "Lottery — official entry"}>
        <Row label="Name" value={p.name} />
        <Row label="Phone" value={formatPhoneDisplay(p.phone)} />
        {p.ticketNumber ? <Row label="Ticket no." value={p.ticketNumber} /> : null}
        <Row label="Locality" value={localityLabels[p.locality] ?? p.locality} />
        {"addressDetail" in p && p.addressDetail ? (
          <Row label="Address" value={p.addressDetail} />
        ) : null}
        {"note" in p && p.note ? <Row label="Note" value={p.note} /> : null}
      </Card>
    );
  }

  if (p.kind === "cricket_interest") {
    return (
      <Card title="Cricket — interest (volunteer will call)">
        <Row label="Contact" value={p.contactName} />
        <Row label="Phone" value={formatPhoneDisplay(p.phone)} />
        {p.teamName ? <Row label="Team idea" value={p.teamName} /> : null}
        {p.note ? <Row label="Note" value={p.note} /> : null}
      </Card>
    );
  }

  if (p.kind === "cricket_team12") {
    return (
      <Card title={`Cricket team — ${p.teamName}`}>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm">
          {p.players.map((pl, i) => (
            <li key={i}>
              {pl.name} · {formatPhoneDisplay(pl.phone)}
            </li>
          ))}
        </ol>
      </Card>
    );
  }

  return (
    <pre className="overflow-x-auto rounded-xl bg-village-cream/50 p-2 text-xs text-village-navy/70">{p.raw}</pre>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass-panel mt-2 rounded-xl p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-village-navy/45">{title}</p>
      <div className="mt-1">{children}</div>
    </div>
  );
}