const fs = require("fs");
const glossaryPath = "c:/Users/DELL/My Works/panchayat-voter-app/src/glossary.ts";
const tsvPath = "c:/Users/DELL/My Works/panchayat-voter-app/tools/voter_names.tsv";
const glossary = fs.readFileSync(glossaryPath, "utf8");
const known = new Set();
for (const m of glossary.matchAll(/aliasesEn:\s*\[([^\]]+)\]/g)) {
  for (const q of m[1].matchAll(/"([^"]+)"/g)) known.add(q[1].toLowerCase());
}
const lines = fs.readFileSync(tsvPath, "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("#"));
function lastWord(s) {
  return s.trim().split(/\s+/).pop() || "";
}
function normEn(e) {
  return e.toLowerCase().replace(/[^a-z]/g, "");
}

const PERSONAL = new Set([
  "rao",
  "ramesh",
  "venkateswarlu",
  "venkatesh",
  "venkatasubbaiah",
  "subbaravu",
  "nageswararao",
  "prasad",
  "suresh",
  "kumar",
  "vijay",
  "mohan",
  "venkataiah",
  "chennaiah",
  "kotaiah",
  "nagaiah",
  "ramaiah",
  "lakshmaiah",
  "malakondaiah",
  "tirupathaiah",
  "venkataramaiah",
  "narasaiah",
  "venkaiah",
  "subbaiah",
  "chandraiah",
  "ratnaiah",
  "ramanaiah",
  "venkatesu",
  "pichaiah",
  "pichchaiah",
  "ravi",
  "venkataswamy",
]);

const voters = [];
for (const line of lines) {
  const c = line.split("\t");
  if (c[0] === "id" || c.length < 6) continue;
  voters.push({ id: c[0], nameTe: c[3], nameEn: c[4] });
}

const clusters = new Map();
for (const v of voters) {
  const te = lastWord(v.nameTe);
  const en = lastWord(v.nameEn);
  if (!te) continue;
  let r = clusters.get(te);
  if (!r) r = { ids: new Set(), en: new Map(), te };
  r.ids.add(v.id);
  const ne = normEn(en);
  if (ne) r.en.set(ne, (r.en.get(ne) || 0) + 1);
  clusters.set(te, r);
}

const byCanon = new Map();
for (const [, r] of clusters) {
  if (r.ids.size < 3) continue;
  const top = [...r.en.entries()].sort((a, b) => b[1] - a[1])[0];
  if (!top) continue;
  const canon = top[0];
  let g = byCanon.get(canon);
  if (!g) g = { canon, voters: 0, teVariants: [], enVariants: new Map(), ids: new Set() };
  g.voters += r.ids.size;
  for (const id of r.ids) g.ids.add(id);
  g.teVariants.push({ te: r.te, n: r.ids.size });
  for (const [e, cnt] of r.en.entries()) g.enVariants.set(e, (g.enVariants.get(e) || 0) + cnt);
  byCanon.set(canon, g);
}

const rows = [...byCanon.values()]
  .filter((g) => g.voters >= 5 && !PERSONAL.has(g.canon))
  .sort((a, b) => b.voters - a.voters);

function title(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const out = [
  "canonical_en\tvoters\tcanonical_te\tte_variants_in_roll\ten_variants_in_roll\tin_glossary",
];
for (const g of rows) {
  const teSorted = g.teVariants.sort((a, b) => b.n - a.n);
  const teVars = teSorted.map((x) => `${x.te}(${x.n})`).join("; ");
  const enVars = [...g.enVariants.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([e, c]) => `${e}(${c})`)
    .join("; ");
  const topTe = teSorted[0]?.te || "";
  const inGl = [...known].some(
    (k) => g.canon === k || g.canon.includes(k) || k.includes(g.canon)
  );
  out.push([title(g.canon), g.voters, topTe, teVars, enVars, inGl ? "yes" : "no"].join("\t"));
}
const outPath = "c:/Users/DELL/My Works/panchayat-voter-app/tools/surname_master_review.tsv";
fs.writeFileSync(outPath, out.join("\n"), "utf8");
console.log("Wrote", rows.length, "rows to", outPath);
console.log("--- preview ---");
for (const line of out.slice(1, 45)) console.log(line);