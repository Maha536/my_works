"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export type CarouselImage = {
  id: string;
  imageUrl: string;
  caption: string | null;
};

export function PanchayatOfficeImageCarousel({ images }: { images: CarouselImage[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (images.length < 2) return;
    const id = setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % images.length;
        const el = scrollerRef.current;
        if (el) {
          const child = el.children[next] as HTMLElement | undefined;
          child?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        }
        return next;
      });
    }, 5000);
    return () => clearInterval(id);
  }, [images.length]);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[16/10] items-center justify-center rounded-2xl border border-dashed border-village-navy/15 bg-village-cream/50 text-sm text-village-navy/50">
        Coming soon…
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div
        ref={scrollerRef}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={() => {
          const el = scrollerRef.current;
          if (!el || images.length === 0) return;
          const w = el.clientWidth || 1;
          setIndex(Math.min(images.length - 1, Math.round(el.scrollLeft / w)));
        }}
      >
        {images.map((img) => (
          <figure
            key={img.id}
            className="relative min-w-full shrink-0 snap-center overflow-hidden rounded-2xl border border-white/60 bg-village-navy/5 shadow-md sm:min-w-[85%]"
          >
            <div className="relative aspect-[16/10] w-full">
              <Image
                src={img.imageUrl}
                alt={img.caption ?? "Panchayat office"}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 560px"
                unoptimized={img.imageUrl.startsWith("/")}
              />
            </div>
            {img.caption ? (
              <figcaption className="bg-village-navy/75 px-3 py-2 text-center text-xs text-white/95">
                {img.caption}
              </figcaption>
            ) : null}
          </figure>
        ))}
      </div>
      {images.length > 1 ? (
        <div className="flex justify-center gap-1.5">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              aria-label={`Photo ${i + 1}`}
              className={`h-2 w-2 rounded-full transition ${i === index ? "bg-village-gold" : "bg-village-navy/20"}`}
              onClick={() => {
                setIndex(i);
                const child = scrollerRef.current?.children[i] as HTMLElement | undefined;
                child?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
              }}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}