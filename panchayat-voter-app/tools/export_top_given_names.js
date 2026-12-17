const fs = require("fs");
const outPath = "c:/Users/DELL/My Works/panchayat-voter-app/tools/given_names_frequent.tsv";
const tsvPath = "c:/Users/DELL/My Works/panchayat-voter-app/tools/voter_names.tsv";
const lines = fs.readFileSync(tsvPath, "utf8").split(/\n/).filter((l) => l && !l.startsWith("#"));

function tokens(s) {
  return s.trim().split(/\s+/).filter(Boolean);
}
function givenTe(nameTe) {
  const t = tokens(nameTe);
  return t.length <= 1 ? (t[0] || "") : t.slice(0, -1).join(" ");
}
function givenEn(nameEn) {
  const t = tokens(nameEn);
  return t.length <= 1 ? (t[0] || "") : t.slice(0, -1).join(" ");
}

const byTe = new Map();
for (const line of lines) {
  const c = line.split("\t");
  if (c[0] === "id") continue;
  const gTe = givenTe(c[3]);
  const gEn = givenEn(c[4]);
  if (!gTe) continue;
  let r = byTe.get(gTe);
  if (!r) r = { n: 0, en: new Map() };
  r.n++;
  if (gEn) r.en.set(gEn, (r.en.get(gEn) || 0) + 1);
  byTe.set(gTe, r);
}

const rows = [...byTe.entries()]
  .filter(([, r]) => r.n >= 2)
  .sort((a, b) => b[1].n - a[1].n);

const out = ["count\tgiven_te\ten_variants"];
for (const [te, r] of rows) {
  const enVar = [...r.en.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([e, c]) => `${e}(${c})`)
    .join("; ");
  out.push(`${r.n}\t${te}\t${enVar}`);
}
fs.writeFileSync(outPath, out.join("\n"), "utf8");
console.log("Wrote", rows.length, "rows (2+ voters) to", outPath);