import Image from "next/image";
import { formatPhoneDisplay } from "@/lib/phone";

type Props = {
  title: string;
  nameEn: string;
  nameTe?: string | null;
  phone?: string | null;
  email?: string | null;
  photoUrl?: string | null;
};

export function CommunityPersonCard({ title, nameEn, nameTe, phone, email, photoUrl }: Props) {
  return (
    <article className="card card-pad flex gap-4 border-village-gold/15">
      <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-village-navy/5">
        {photoUrl ? (
          <Image
            src={photoUrl}
            alt={nameEn}
            fill
            className="object-cover"
            sizes="96px"
            unoptimized={photoUrl.startsWith("/")}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-village-navy/25">
            {nameEn.slice(0, 1)}
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">{title}</p>
        <h3 className="font-display mt-1 text-lg font-semibold text-village-navy">{nameEn}</h3>
        {nameTe ? <p className="font-te text-sm text-village-navy/55">{nameTe}</p> : null}
        <ul className="mt-2 space-y-0.5 text-sm text-village-navy/75">
          {phone ? (
            <li>
              <a className="font-medium text-village-navy underline decoration-village-gold/60" href={`tel:${phone}`}>
                {formatPhoneDisplay(phone)}
              </a>
            </li>
          ) : null}
          {email ? (
            <li>
              <a className="break-all underline decoration-village-gold/40" href={`mailto:${email}`}>
                {email}
              </a>
            </li>
          ) : null}
        </ul>
      </div>
    </article>
  );
}