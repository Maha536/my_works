import type { ReactNode } from "react";

export function SectionCard({
  title,
  titleTe,
  icon,
  children,
  id,
}: {
  title: string;
  titleTe?: string;
  icon?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="card card-pad scroll-mt-24">
      <div className="flex items-start gap-3 border-b border-white/40 pb-3">
        {icon ? (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/40 bg-white/45 text-village-navy backdrop-blur-md">
            {icon}
          </div>
        ) : null}
        <div>
          <h2 className="section-title">{title}</h2>
          {titleTe ? (
            <p className="font-te mt-0.5 text-sm text-village-navy/60">{titleTe}</p>
          ) : null}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}