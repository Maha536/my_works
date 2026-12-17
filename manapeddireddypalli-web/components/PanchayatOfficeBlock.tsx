import Link from "next/link";
import { PanchayatOfficeImageCarousel } from "@/components/PanchayatOfficeImageCarousel";
import { googleMapsDirectionsUrl, resolveMapCoords, resolveMapEmbedUrl } from "@/lib/panchayat-profile";
import type { PanchayatOfficeImage, PanchayatProfile } from "@prisma/client";
import { villagePublic } from "@/lib/village-data";

type Props = {
  profile: PanchayatProfile;
  images: PanchayatOfficeImage[];
};

export function PanchayatOfficeBlock({ profile, images }: Props) {
  const { lat, lng, label } = resolveMapCoords(profile);
  const directionsUrl = googleMapsDirectionsUrl(lat, lng, label);
  const embedUrl = resolveMapEmbedUrl(profile);

  return (
    <section className="card overflow-hidden border-village-gold/20">
      <div className="grid gap-0 lg:grid-cols-2">
        <div className="card-pad border-b border-village-navy/5 lg:border-b-0 lg:border-r">
          <h2 className="font-display text-xl font-semibold text-village-navy">Panchayat office</h2>
          <p className="font-te mt-0.5 text-sm text-village-navy/55">పంచాయతీ కార్యాలయం</p>
          <PanchayatOfficeImageCarousel
            images={images.map((i) => ({ id: i.id, imageUrl: i.imageUrl, caption: i.caption }))}
          />
        </div>

        <div className="flex flex-col">
          <div className="card-pad space-y-3 border-b border-village-navy/5">
            <h3 className="text-xs font-bold uppercase tracking-widest text-village-gold">Panchayat info</h3>
            {profile.infoEn ? (
              <p className="text-sm leading-relaxed text-village-navy/80">{profile.infoEn}</p>
            ) : null}
            {profile.infoTe ? <p className="font-te text-sm leading-relaxed text-village-navy/65">{profile.infoTe}</p> : null}
            <dl className="grid gap-2 text-sm text-village-navy/75">
              <span className="text-village-navy/50">
                {villagePublic.gramPanchayat} · LGD {villagePublic.lgdCode} · PIN {villagePublic.pincode}
              </span>
              {profile.officeAddress ? (
                <div>
                  <dt className="text-xs font-semibold uppercase text-village-navy/45">Address</dt>
                  <dd>{profile.officeAddress}</dd>
                </div>
              ) : null}
              {profile.officeHours ? (
                <div>
                  <dt className="text-xs font-semibold uppercase text-village-navy/45">Hours</dt>
                  <dd>{profile.officeHours}</dd>
                </div>
              ) : null}
            </dl>
            <Link
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex w-full justify-center sm:w-auto"
            >
              Navigate in Google Maps
            </Link>
          </div>
          <div className="relative min-h-[14rem] flex-1 bg-village-cream/40 lg:min-h-[16rem]">
            <iframe
              title="Panchayat office on Google Maps"
              src={embedUrl}
              className="absolute inset-0 h-full w-full border-0"
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          </div>
        </div>
      </div>
    </section>
  );
}