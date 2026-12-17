const fs = require("fs");
const canonPath = "c:/Users/DELL/My Works/panchayat-voter-app/tools/surname_canonical.tsv";
const tsvPath = "c:/Users/DELL/My Works/panchayat-voter-app/tools/voter_names.tsv";
const outPath = "c:/Users/DELL/My Works/panchayat-voter-app/tools/singleton_surnames.tsv";

const canonTe = new Set();
for (const line of fs.readFileSync(canonPath, "utf8").split(/\n/)) {
  if (!line || line.startsWith("#")) continue;
  const [, te] = line.split("\t");
  if (te && te !== "canonical_te") canonTe.add(te);
}

const lines = fs.readFileSync(tsvPath, "utf8").split(/\n/).filter((l) => l && !l.startsWith("#"));
function lastWord(s) {
  return s.trim().split(/\s+/).pop() || "";
}
function normEn(e) {
  return e.toLowerCase().replace(/[^a-z]/g, "");
}

const byTe = new Map();
for (const line of lines) {
  const c = line.split("\t");
  if (c[0] === "id" || c.length < 6) continue;
  const te = lastWord(c[3]);
  if (!te || te.length < 2) continue;
  let r = byTe.get(te);
  if (!r) r = { rows: [] };
  r.rows.push({ id: c[0], nameTe: c[3], nameEn: c[4], ward: c[1], epic: c[2] });
  byTe.set(te, r);
}

const out = ["id\tward\tepic\tname_te\tname_en\tte_last_word\ten_last"];
for (const [te, r] of byTe) {
  if (r.rows.length !== 1) continue;
  if (canonTe.has(te)) continue;
  const row = r.rows[0];
  out.push(
    [row.id, row.ward, row.epic, row.nameTe, row.nameEn, te, lastWord(row.nameEn)].join("\t")
  );
}
fs.writeFileSync(outPath, out.join("\n"), "utf8");
console.log("Singleton voters with non-canonical Telugu last word:", out.length - 1);
console.log("Wrote", outPath);