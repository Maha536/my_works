import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(__dirname, "..", "public", "events");

/** Rich navy/gold card art — one illustration per festival slug */
const EVENT_ART = {
  "default.svg": {
    title: "Festival",
    accent: "#c9a84c",
    art: `<g transform="translate(320,48)">
      <circle cx="100" cy="100" r="88" fill="#c9a84c" fill-opacity="0.15" stroke="#c9a84c" stroke-opacity="0.5" stroke-width="2"/>
      <path d="M100 40 L108 76 L146 76 L114 96 L126 132 L100 112 L74 132 L86 96 L54 76 L92 76 Z" fill="#c9a84c" fill-opacity="0.85"/>
    </g>`,
  },
  "housy.svg": {
    title: "Housy",
    accent: "#e8b84a",
    art: `<g transform="translate(300,56)">
      <rect x="20" y="20" width="160" height="200" rx="12" fill="#fff" fill-opacity="0.08" stroke="#e8b84a" stroke-opacity="0.6" stroke-width="2"/>
      ${[0, 1, 2, 3, 4].flatMap((row) =>
        [0, 1, 2].map(
          (col) =>
            `<rect x="${36 + col * 48}" y="${44 + row * 36}" width="36" height="28" rx="4" fill="#e8b84a" fill-opacity="${0.2 + ((row + col) % 3) * 0.08}"/>`
        )
      ).join("")}
      <text x="100" y="178" text-anchor="middle" fill="#e8b84a" font-family="system-ui" font-size="14" font-weight="700">TAMBOLA</text>
    </g>`,
  },
  "bhogi-manta.svg": {
    title: "Bhogi",
    accent: "#f97316",
    art: `<g transform="translate(310,70)">
      <ellipse cx="100" cy="160" rx="70" ry="18" fill="#000" fill-opacity="0.35"/>
      <path d="M60 160 Q100 40 140 160 Z" fill="#f97316" fill-opacity="0.25" stroke="#fbbf24" stroke-width="2"/>
      <path d="M75 140 Q85 80 95 120 Q100 60 105 120 Q115 80 125 140" fill="none" stroke="#fde68a" stroke-width="3" stroke-linecap="round"/>
      <path d="M90 100 Q100 50 110 95" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="2"/>
      <circle cx="88" cy="75" r="4" fill="#fde68a"/><circle cx="108" cy="65" r="3" fill="#fbbf24"/>
    </g>`,
  },
  "rangoli.svg": {
    title: "Rangoli",
    accent: "#ec4899",
    art: `<g transform="translate(318,58)">
      ${[88, 68, 48, 28].map(
        (r, i) =>
          `<circle cx="100" cy="100" r="${r}" fill="none" stroke="${["#ec4899", "#f472b6", "#c9a84c", "#a855f7"][i]}" stroke-opacity="0.7" stroke-width="2"/>`
      ).join("")}
      ${Array.from({ length: 8 }).map(
        (_, i) =>
          `<line x1="100" y1="100" x2="${100 + 85 * Math.cos((i * Math.PI) / 4)}" y2="${100 + 85 * Math.sin((i * Math.PI) / 4)}" stroke="#ec4899" stroke-opacity="0.4" stroke-width="1.5"/>`
      ).join("")}
      <circle cx="100" cy="100" r="12" fill="#ec4899" fill-opacity="0.9"/>
    </g>`,
  },
  "movie-night.svg": {
    title: "Movie",
    accent: "#6366f1",
    art: `<g transform="translate(292,52)">
      <rect x="40" y="50" width="200" height="120" rx="8" fill="#0f172a" stroke="#6366f1" stroke-width="2"/>
      <polygon points="110,85 110,135 150,110" fill="#6366f1" fill-opacity="0.9"/>
      <circle cx="60" cy="30" r="3" fill="#fff" fill-opacity="0.5"/><circle cx="80" cy="22" r="2" fill="#fff" fill-opacity="0.35"/>
      <circle cx="220" cy="28" r="3" fill="#fff" fill-opacity="0.45"/>
    </g>`,
  },
  "kolatam.svg": {
    title: "Kolatam",
    accent: "#14b8a6",
    art: `<g transform="translate(300,64)">
      ${[0, 1, 2, 3].map((i) => {
        const x = 40 + i * 36;
        return `<line x1="${x}" y1="40" x2="${x + 20}" y2="160" stroke="#14b8a6" stroke-width="4" stroke-linecap="round"/>
        <circle cx="${x + 10}" cy="175" r="14" fill="#14b8a6" fill-opacity="0.35"/>`;
      }).join("")}
      <path d="M30 90 Q100 60 170 90" fill="none" stroke="#5eead4" stroke-width="2" stroke-dasharray="6 4"/>
    </g>`,
  },
  "lottery.svg": {
    title: "Lottery",
    accent: "#c9a84c",
    art: `<g transform="translate(295,58)">
      <rect x="50" y="30" width="140" height="90" rx="6" fill="#c9a84c" fill-opacity="0.2" stroke="#c9a84c" stroke-width="2" transform="rotate(-8 120 75)"/>
      <rect x="70" y="55" width="140" height="90" rx="6" fill="#071525" stroke="#fde68a" stroke-width="2" transform="rotate(6 140 100)"/>
      <text x="140" y="108" text-anchor="middle" fill="#fde68a" font-family="Georgia" font-size="22" font-weight="700">777</text>
      <text x="140" y="128" text-anchor="middle" fill="#c9a84c" font-family="system-ui" font-size="11">LUCKY DRAW</text>
    </g>`,
  },
  "cricket.svg": {
    title: "Cricket",
    accent: "#22c55e",
    art: `<g transform="translate(308,72)">
      <rect x="95" y="30" width="14" height="130" rx="4" fill="#a16207" transform="rotate(-25 102 95)"/>
      <rect x="88" y="25" width="28" height="22" rx="3" fill="#22c55e" transform="rotate(-25 102 36)"/>
      <circle cx="155" cy="145" r="22" fill="#ef4444" fill-opacity="0.85"/>
      <path d="M145 145 Q155 125 168 140" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="2"/>
    </g>`,
  },
  "more-programmes.svg": {
    title: "Soon",
    accent: "#94a3b8",
    art: `<g transform="translate(302,58)">
      <rect x="50" y="40" width="130" height="110" rx="8" fill="#fff" fill-opacity="0.06" stroke="#94a3b8" stroke-width="2"/>
      <line x1="50" y1="70" x2="180" y2="70" stroke="#94a3b8" stroke-opacity="0.4"/>
      <circle cx="75" cy="95" r="8" fill="#94a3b8" fill-opacity="0.3"/><circle cx="115" cy="95" r="8" fill="#94a3b8" fill-opacity="0.2"/>
      <text x="155" y="130" fill="#c9a84c" font-size="36" font-weight="700">+</text>
    </g>`,
  },
};

function svg(file, { title, accent, art }) {
  const id = file.replace(/\W/g, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="560" height="360" viewBox="0 0 560 360" role="img" aria-label="${title}">
  <defs>
    <linearGradient id="bg-${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#071525"/>
      <stop offset="55%" stop-color="#0c2340"/>
      <stop offset="100%" stop-color="#153a5e"/>
    </linearGradient>
  </defs>
  <rect width="560" height="360" fill="url(#bg-${id})"/>
  <path d="M0 250 Q200 200 400 240 T560 260" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="2"/>
  ${art}
  <text x="36" y="300" fill="${accent}" font-family="Georgia,serif" font-size="38" font-weight="600">${title}</text>
  <text x="36" y="328" fill="#ffffff" fill-opacity="0.5" font-family="system-ui,sans-serif" font-size="14">Sankranthi Sambaralu · Peddireddipalle</text>
</svg>`;
}

await mkdir(outDir, { recursive: true });
for (const [file, meta] of Object.entries(EVENT_ART)) {
  await writeFile(path.join(outDir, file), svg(file, meta), "utf8");
}
console.log("Wrote", Object.keys(EVENT_ART).length, "event illustrations to public/events/");