import Image from "next/image";
import { rankLabel } from "@/lib/winners";
import type { EditionWinner } from "@prisma/client";

export function WinnerCard({ winner }: { winner: EditionWinner }) {
  return (
    <article className="card overflow-hidden border-village-gold/25">
      <div className="flex flex-col sm:flex-row">
        <div className="relative aspect-[4/3] w-full bg-village-navy/5 sm:aspect-auto sm:w-40 sm:min-h-[10rem]">
          {winner.photoUrl ? (
            <Image
              src={winner.photoUrl}
              alt={winner.nameEn}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, 10rem"
              unoptimized={winner.photoUrl.startsWith("/")}
            />
          ) : (
            <div className="flex h-full min-h-[8rem] items-center justify-center text-3xl font-semibold text-village-gold/40">
              {rankLabel(winner.rank)}
            </div>
          )}
        </div>
        <div className="card-pad flex min-w-0 flex-1 flex-col justify-center">
          <p className="text-xs font-bold uppercase tracking-widest text-village-gold">
            {rankLabel(winner.rank)} place
          </p>
          <h3 className="font-display mt-1 text-xl font-semibold text-village-navy">{winner.nameEn}</h3>
          {winner.nameTe ? <p className="font-te text-sm text-village-navy/55">{winner.nameTe}</p> : null}
          {winner.prize ? (
            <p className="mt-2 text-sm font-medium text-village-navy/80">
              <span className="text-village-navy/50">Prize: </span>
              {winner.prize}
            </p>
          ) : null}
          {winner.note ? <p className="mt-1 text-sm text-village-navy/65">{winner.note}</p> : null}
        </div>
      </div>
    </article>
  );
}