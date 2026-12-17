/** Cream wave between navy hero and page body. */
export function HeroWave() {
  return (
    <div
      className="pointer-events-none absolute bottom-0 left-0 right-0 h-14 text-village-cream sm:h-20"
      aria-hidden
    >
      <svg
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        className="h-full w-full fill-current drop-shadow-sm"
      >
        <path d="M0,40 C320,88 480,8 720,40 C960,72 1120,16 1440,48 L1440,80 L0,80 Z" />
      </svg>
    </div>
  );
}