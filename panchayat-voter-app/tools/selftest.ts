import { readFileSync } from "node:fs";
import { looseKey } from "../src/phonetics";
import { searchVoters } from "../src/search";
import type { Voter } from "../src/types";

const voters = JSON.parse(readFileSync(new URL("./voters.json", import.meta.url), "utf8")) as Voter[];
let failed = 0;

function check(label: string, ok: boolean) {
  if (!ok) {
    failed += 1;
    console.error("FAIL", label);
  }
}

for (const voter of voters) {
  if (looseKey(voter.nameTe) !== voter.nameKey) {
    console.error("key mismatch", voter.id, voter.nameTe, looseKey(voter.nameTe), voter.nameKey);
    failed += 1;
    break;
  }
}

const names = (query: string) => searchVoters(voters, query, 8).map((match) => `${match.voter.id}:${match.voter.nameEn}`);

const suresh = searchVoters(voters, "suresh", 5);
check("suresh finds Konda", suresh.some((match) => match.voter.epic === "TZE1702919" && !match.similar));

const telugu = searchVoters(voters, "శ్రీనివాసు", 8);
check("telugu prefix", telugu.some((match) => match.voter.nameEn.includes("Shrinivasulu")));

const typo = searchVoters(voters, "venkateshwarlu", 8);
check("english variant", typo.some((match) => match.voter.nameEn.toLowerCase().includes("venkateswarlu")));

const epic = searchVoters(voters, "tze1545367", 3);
check("epic exact", epic[0]?.voter.id === 1 && !epic[0].similar);

const serial = searchVoters(voters, "123-67-3", 3);
check("assembly serial", serial[0]?.voter.id === 1);

console.log("suresh", names("suresh"));
console.log("venkateshwarlu", names("venkateshwarlu"));
console.log("srinivasulu", names("srinivasulu"));
console.log(failed === 0 ? "ok" : `${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
