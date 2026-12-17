import Link from "next/link";

export type Crumb = { label: string; href?: string };

export function Breadcrumbs({
  items,
  inverted,
}: {
  items: Crumb[];
  inverted?: boolean;
}) {
  const linkClass = inverted
    ? "text-white/70 hover:text-village-gold-light"
    : "text-village-navy/60 hover:text-village-navy";
  const currentClass = inverted ? "text-white/90" : "text-village-navy";
  const sepClass = inverted ? "text-white/40" : "text-village-navy/30";

  return (
    <nav aria-label="Breadcrumb" className="text-xs sm:text-sm">
      <ol className="flex flex-wrap items-center gap-1">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex items-center gap-1">
              {i > 0 ? <span className={sepClass}>/</span> : null}
              {item.href && !isLast ? (
                <Link href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              ) : (
                <span className={isLast ? currentClass : linkClass}>{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}