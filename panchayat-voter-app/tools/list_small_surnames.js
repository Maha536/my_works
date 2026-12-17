const fs = require("fs");
const canonPath = "c:/Users/DELL/My Works/panchayat-voter-app/tools/surname_canonical.tsv";
const tsvPath = "c:/Users/DELL/My Works/panchayat-voter-app/tools/voter_names.tsv";

const canonTe = new Set();
const canonEn = new Set();
for (const line of fs.readFileSync(canonPath, "utf8").split(/\n/)) {
  if (!line || line.startsWith("#")) continue;
  const [en, te] = line.split("\t");
  if (en === "canonical_en") continue;
  if (en) canonEn.add(en.toLowerCase());
  if (te) canonTe.add(te);
}

const lines = fs.readFileSync(tsvPath, "utf8").split(/\n/).filter((l) => l && !l.startsWith("#"));
function lastWord(s) {
  return s.trim().split(/\s+/).pop() || "";
}
function normEn(e) {
  return e.toLowerCase().replace(/[^a-z]/g, "");
}

const PERSONAL = new Set([
  "rao", "ramesh", "venkateswarlu", "venkatesh", "prasad", "suresh", "kumar", "vijay", "mohan",
  "venkataiah", "chennaiah", "kotaiah", "nagaiah", "ramaiah", "lakshmaiah", "malakondaiah",
  "tirupathaiah", "venkataramaiah", "narasaiah", "venkaiah", "subbaiah", "chandraiah", "ratnaiah",
  "ramanaiah", "venkatesu", "ravi", "venkataswamy", "subbaravu", "nageswararao", "venkatasubbaiah",
  "shrinivasulu", "kondaiah", "thirupalu", "mahalakshmaiah", "venkataramanaiah", "venkaiah",
  "pichchaiah", "pichaiah", "krushnaiah", "chenchaiah", "tirupatalu", "venkatesh", "malakondaiah",
  "peraiah", "chinaiah", "chinnaiah", "gangiah", "pullaiah", "basavaiah", "lingaiah", "murali",
  "ganesh", "rajendra", "radhakrushna", "nagaraju", "satyanarayana", "narayana", "unknown",
  "prakasham", "venkatapati", "timmaraju", "subbarayudu", "subbarao", "sudhakar", "mahesh",
]);

function isCovered(te, domEn) {
  if (canonTe.has(te)) return true;
  if (domEn && canonEn.has(domEn)) return true;
  return false;
}

const byTe = new Map();
for (const line of lines) {
  const c = line.split("\t");
  if (c[0] === "id" || c.length < 6) continue;
  const te = lastWord(c[3]);
  const en = lastWord(c[4]);
  if (!te || te.length < 2) continue;
  let r = byTe.get(te);
  if (!r) r = { ids: new Set(), en: new Map() };
  r.ids.add(c[0]);
  const ne = normEn(en);
  if (ne) r.en.set(ne, (r.en.get(ne) || 0) + 1);
  byTe.set(te, r);
}

const buckets = { two: [], three: [], four: [] };
for (const [te, r] of byTe) {
  const n = r.ids.size;
  if (n < 2 || n > 4) continue;
  const domEn = [...r.en.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
  if (domEn && PERSONAL.has(domEn)) continue;
  if (isCovered(te, domEn)) continue;
  const enVar = [...r.en.entries()].map(([e, c]) => `${e}(${c})`).join(", ");
  const row = { te, n, domEn, enVar };
  if (n === 2) buckets.two.push(row);
  else if (n === 3) buckets.three.push(row);
  else buckets.four.push(row);
}

for (const k of ["four", "three", "two"]) {
  buckets[k].sort((a, b) => b.n - a.n || a.te.localeCompare(b.te));
}

const all = [...buckets.four, ...buckets.three, ...buckets.two];
console.log("Small surnames (2–4 voters, not in canonical):", all.length);
for (let i = 0; i < all.length; i++) {
  const x = all[i];
  console.log(`${i + 1}. ${x.te} | ${x.n} voters | en: ${x.domEn || "?"} | ${x.enVar}`);
}