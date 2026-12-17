import Link from "next/link";
import { VillageProfileHero } from "@/components/VillageProfileHero";
import { villageContact } from "@/lib/contact";
import { villagePublic } from "@/lib/village-data";
export default function ContactPage() {
  const c = villageContact;
  const v = villagePublic;

  return (
    <>
      <VillageProfileHero
        eyebrow={`CONTACT · ${v.mandal.toUpperCase()} · PIN ${v.pincode}`}
        showCommunityBadge={false}
      />

      <div className="content-below-hero grid gap-5 lg:grid-cols-2">
        <section className="card card-pad">
          <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Reach us</p>
          <h2 className="font-display mt-2 text-2xl font-semibold text-village-navy">Contact organisers</h2>
          <p className="mt-3 text-sm leading-relaxed text-village-navy/70">{c.enquiryNote}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={c.instagram.href}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary"
            >
              Instagram {c.instagram.label}
            </a>
            <a href={`mailto:${c.email}`} className="btn-secondary">
              Email us
            </a>
            <Link href="/sankranthi" className="btn-secondary">
              Sankranthi 2027
            </Link>
          </div>
          <p className="mt-4 text-sm text-village-navy/70">
            Email:{" "}
            <a href={`mailto:${c.email}`} className="font-medium text-village-gold hover:text-village-navy">
              {c.email}
            </a>
          </p>
        </section>

        <section className="card card-pad">
          <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Location</p>
          <h2 className="font-display mt-2 text-2xl font-semibold text-village-navy">{c.villageName}</h2>
          <p className="font-te mt-1 text-village-navy/55">{v.nameTe}</p>
          <ul className="mt-4 space-y-2 text-sm text-village-navy/75">
            <li>
              {c.mandal} mandal · {c.district}
            </li>
            <li>Andhra Pradesh · PIN {c.pincode}</li>
            <li>LGD {v.lgdCode}</li>
          </ul>
          <Link href="/village" className="mt-4 inline-block text-sm font-semibold text-village-gold hover:text-village-navy">
            Full village profile →
          </Link>
        </section>

        <section className="card card-pad lg:col-span-2">
          <p className="text-[10px] font-bold uppercase tracking-widest text-village-gold">Emergency</p>
          <p className="mt-2 text-sm text-village-navy/65">Not for festival enquiries — life-threatening and health emergencies only.</p>
          <ul className="mt-4 flex flex-wrap gap-4">
            {c.emergency.map((e) => (
              <li key={e.number} className="rounded-xl border border-village-saffron/25 bg-village-saffron/10 px-4 py-3">
                <p className="font-display text-2xl font-semibold text-village-navy">{e.number}</p>
                <p className="text-xs text-village-navy/65">{e.label}</p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-village-navy/70">
            Nearest PHC details are on the{" "}
            <Link href="/village#services" className="text-village-gold hover:text-village-navy">
              village page
            </Link>
            .
          </p>
        </section>
      </div>
    </>
  );
}