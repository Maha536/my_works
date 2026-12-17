import type { ReactNode } from "react";

export function Pill({
  children,
  inverted,
  gold,
}: {
  children: ReactNode;
  inverted?: boolean;
  gold?: boolean;
}) {
  if (inverted) {
    return <span className="glass-pill-invert">{children}</span>;
  }
  if (gold) {
    return <span className="pill-gold">{children}</span>;
  }
  return <span className="pill">{children}</span>;
}