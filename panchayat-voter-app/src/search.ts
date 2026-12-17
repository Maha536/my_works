import { getGlossaryContext, glossaryScoreBoost } from "./glossary";
import { looseKey, skeleton } from "./phonetics";
import type { Match, Voter } from "./types";

type QueryContext = {
  raw: string;
  upper: string;
  compact: string;
  key: string;
  skel: string;
  isTelugu: boolean;
  teFolded: string;
};

function buildContext(raw: string): QueryContext | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const key = looseKey(trimmed);
  return {
    raw: trimmed,
    upper: trimmed.toUpperCase().replace(/\s+/g, ""),
    compact: trimmed.replace(/\s+/g, ""),
    key,
    skel: skeleton(key),
    isTelugu: /[\u0c00-\u0c7f]/.test(trimmed),
    teFolded: trimmed.replace(/\s+/g, ""),
  };
}

function houseKey(house: string): string {
  return house.toUpperCase().replace(/\s+/g, "");
}

function distance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length || !b.length) return Math.max(a.length, b.length);
  if (Math.abs(a.length - b.length) > 2) return 3;
  const prev = new Array(b.length + 1);
  const cur = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j += 1) prev[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    cur[0] = i;
    let rowMin = cur[0];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (rowMin > 2) return 3;
    for (let j = 0; j <= b.length; j += 1) prev[j] = cur[j];
  }
  return prev[b.length];
}

function scoreKeyField(
  fieldKey: string,
  ctx: QueryContext,
  scores: { exact: number; prefix: number; tokenExact: number; tokenPrefix: number; skelPrefix: number; skelFuzzy: number }
): number {
  if (fieldKey === ctx.key) return scores.exact;
  let best = 0;
  if (fieldKey.startsWith(ctx.key) || ctx.key.startsWith(fieldKey)) best = Math.max(best, scores.prefix);

  const tokens = fieldKey.split(" ");
  for (const token of tokens) {
    if (!token) continue;
    if (token === ctx.key) best = Math.max(best, scores.tokenExact);
    else if (token.startsWith(ctx.key) || (ctx.key.length >= 4 && ctx.key.startsWith(token))) best = Math.max(best, scores.tokenPrefix);
  }

  const fieldSkel = skeleton(fieldKey);
  if (ctx.skel.length >= 3 && fieldSkel.startsWith(ctx.skel)) best = Math.max(best, scores.skelPrefix);

  if (best < scores.skelFuzzy && ctx.skel.length >= 4) {
    for (const token of tokens) {
      const tokenSkel = skeleton(token);
      if (tokenSkel && distance(ctx.skel, tokenSkel) === 1) {
        best = Math.max(best, scores.skelFuzzy);
        break;
      }
    }
    if (best < scores.skelFuzzy - 20 && fieldSkel && distance(ctx.skel, fieldSkel) <= 1) {
      best = Math.max(best, scores.skelFuzzy - 20);
    }
  }

  return best;
}

function scoreTeluguField(nameTe: string, ctx: QueryContext, startBoost: number, containsBoost: number): number {
  if (!ctx.isTelugu || ctx.teFolded.length < 2) return 0;
  const folded = nameTe.replace(/\s+/g, "");
  if (folded.startsWith(ctx.teFolded)) return startBoost;
  if (ctx.teFolded.length >= 3 && folded.includes(ctx.teFolded)) return containsBoost;
  return 0;
}

function scoreVoter(voter: Voter, ctx: QueryContext, glossary: ReturnType<typeof getGlossaryContext>): number {
  if (voter.epic === ctx.upper) return 1000;
  if (ctx.upper.length >= 4 && voter.epic.startsWith(ctx.upper)) return 860;
  if (voter.acRef === ctx.compact) return 940;
  if (/^\d+$/.test(ctx.compact) && Number(ctx.compact) === voter.id) return 930;
  if (
    /^\d+-\d+$/.test(ctx.compact) &&
    (voter.acRef.endsWith(`-${ctx.compact}`) || `${voter.partNo}-${voter.acSerial}` === ctx.compact)
  ) {
    return 900;
  }
  if (houseKey(ctx.raw) === houseKey(voter.house) && /[0-9]/.test(ctx.raw)) return 820;

  if (ctx.key.length < 2) return 0;

  let best = glossaryScoreBoost(voter, glossary);

  best = Math.max(
    best,
    scoreKeyField(voter.nameKey, ctx, {
      exact: 800,
      prefix: 740,
      tokenExact: 760,
      tokenPrefix: 700,
      skelPrefix: 680,
      skelFuzzy: 560,
    })
  );

  if (best < 660) {
    const tokens = voter.nameKey.split(" ");
    for (const token of tokens) {
      const tokenSkel = skeleton(token);
      if (ctx.skel.length >= 3 && tokenSkel && (tokenSkel.startsWith(ctx.skel) || ctx.skel.startsWith(tokenSkel))) {
        best = Math.max(best, 660);
        break;
      }
    }
  }

  best = Math.max(
    best,
    scoreKeyField(voter.relationKey, ctx, {
      exact: 790,
      prefix: 730,
      tokenExact: 750,
      tokenPrefix: 690,
      skelPrefix: 670,
      skelFuzzy: 550,
    })
  );

  best = Math.max(best, scoreTeluguField(voter.nameTe, ctx, 770, 640));
  best = Math.max(best, scoreTeluguField(voter.relationNameTe, ctx, 760, 630));

  return best;
}

let epicIndex: Map<string, Voter> | null = null;
let idIndex: Map<number, Voter> | null = null;
let indexSource: Voter[] | null = null;

function ensureIndexes(voters: Voter[]) {
  if (indexSource === voters && epicIndex && idIndex) return;
  epicIndex = new Map();
  idIndex = new Map();
  for (const voter of voters) {
    epicIndex.set(voter.epic.toUpperCase(), voter);
    idIndex.set(voter.id, voter);
  }
  indexSource = voters;
}

export function searchVoters(voters: Voter[], raw: string, limit = 40): Match[] {
  const ctx = buildContext(raw);
  if (!ctx) return [];

  ensureIndexes(voters);
  const glossary = getGlossaryContext(ctx.raw);

  if (/^[A-Z]{3}\d{4,}$/.test(ctx.upper)) {
    const exact = epicIndex!.get(ctx.upper);
    if (exact) return [{ voter: exact, score: 1000, similar: false }];
    const prefixMatches: Match[] = [];
    for (const voter of voters) {
      if (voter.epic.startsWith(ctx.upper)) prefixMatches.push({ voter, score: 860, similar: false });
      if (prefixMatches.length >= limit) break;
    }
    if (prefixMatches.length) return prefixMatches.slice(0, limit);
  }

  if (/^\d+$/.test(ctx.compact)) {
    const id = Number(ctx.compact);
    const byId = idIndex!.get(id);
    if (byId) return [{ voter: byId, score: 930, similar: false }];
  }

  const matches: Match[] = [];
  for (const voter of voters) {
    const score = scoreVoter(voter, ctx, glossary);
    if (score >= 540) matches.push({ voter, score, similar: score < 700 });
  }
  matches.sort((a, b) => b.score - a.score || a.voter.id - b.voter.id);
  return matches.slice(0, limit);
}

export function householdOf(voters: Voter[], voter: Voter): Voter[] {
  const key = houseKey(voter.house);
  if (!key) return [voter];
  return voters
    .filter((item) => item.ward === voter.ward && houseKey(item.house) === key)
    .sort((a, b) => a.id - b.id);
}

export function isSharedPlaceholder(house: string): boolean {
  const key = houseKey(house);
  return ["", "NA", "N.A", "N.A.", "00", "0", "0-00", "A", "OO"].includes(key);
}
