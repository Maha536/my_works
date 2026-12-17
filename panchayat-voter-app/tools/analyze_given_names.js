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

const byFullTe = new Map();
const byFullEn = new Map();
const firstTe = new Map();
const firstEn = new Map();

for (const line of lines) {
  const c = line.split("\t");
  if (c[0] === "id" || c.length < 6) continue;
  const gTe = givenTe(c[3]);
  const gEn = givenEn(c[4]);
  if (gTe) {
    byFullTe.set(gTe, (byFullTe.get(gTe) || 0) + 1);
    const ft = tokens(gTe)[0];
    if (ft) firstTe.set(ft, (firstTe.get(ft) || 0) + 1);
  }
  if (gEn) {
    const key = gEn.toLowerCase();
    byFullEn.set(key, (byFullEn.get(key) || 0) + 1);
    const fe = tokens(gEn)[0];
    if (fe) firstEn.set(fe.toLowerCase(), (firstEn.get(fe.toLowerCase()) || 0) + 1);
  }
}

console.log("Voters:", lines.length - 1);
console.log("Unique full given names (Telugu):", byFullTe.size);
console.log("Unique full given names (English key):", byFullEn.size);
console.log("\nTop 25 first Telugu tokens:");
for (const [k, n] of [...firstTe.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25)) {
  console.log(n, k);
}
console.log("\nTop 25 first English tokens:");
for (const [k, n] of [...firstEn.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25)) {
  console.log(n, k);
}

// Frequent full Telugu given strings (2+ voters) - sample
const multi = [...byFullTe.entries()].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]);
console.log("\nFull Telugu given (2+ voters):", multi.length);
for (const [g, n] of multi.slice(0, 40)) {
  const ens = new Map();
  for (const line of lines) {
    const c = line.split("\t");
    if (c[0] === "id") continue;
    if (givenTe(c[3]) === g) {
      const e = givenEn(c[4]);
      ens.set(e, (ens.get(e) || 0) + 1);
    }
  }
  const enTop = [...ens.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([e, c]) => `${e}(${c})`).join(" | ");
  console.log(`${n}\t${g}\t${enTop}`);
}