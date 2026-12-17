const fs = require("fs");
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
function normEn(s) {
  return s.toLowerCase().replace(/[^a-z ]/g, "").trim();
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

const conflicts = [...byTe.entries()]
  .filter(([, r]) => r.n >= 5 && r.en.size > 1)
  .sort((a, b) => b[1].n - a[1].n);

console.log("Telugu given names (5+ voters) with multiple English spellings:", conflicts.length);
for (const [te, r] of conflicts.slice(0, 50)) {
  const vars = [...r.en.entries()].sort((a, b) => b[1] - a[1]).map(([e, c]) => `${e}(${c})`).join(" | ");
  console.log(`${r.n}\t${te}\t${vars}`);
}

// Broken-looking Telugu first tokens
const badFirst = new Map();
for (const [te] of byTe) {
  const ft = tokens(te)[0];
  if (ft && ft.length <= 3) {
    badFirst.set(ft, (badFirst.get(ft) || 0) + byTe.get(te).n);
  }
}
console.log("\nShort first tokens (possible split errors):");
for (const [k, n] of [...badFirst.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20)) {
  console.log(n, k);
}