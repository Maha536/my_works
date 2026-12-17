import AsyncStorage from "@react-native-async-storage/async-storage";
import { looseKey } from "./phonetics";
import type { Voter } from "./types";

const STORAGE_KEY = "voterNameCorrections";

export type VoterNameCorrection = {
  nameTe?: string;
  nameEn?: string;
  relationNameTe?: string;
  relationNameEn?: string;
  alive?: boolean;
  phone?: string;
};

export type CorrectionMap = Record<number, VoterNameCorrection>;

export async function loadCorrections(): Promise<CorrectionMap> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as CorrectionMap;
    return typeof parsed === "object" && parsed ? parsed : {};
  } catch {
    return {};
  }
}

export async function saveCorrections(map: CorrectionMap): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

export async function setVoterCorrection(id: number, patch: VoterNameCorrection): Promise<CorrectionMap> {
  const map = await loadCorrections();
  const prev = map[id] ?? {};
  map[id] = { ...prev, ...patch };
  await saveCorrections(map);
  return map;
}

export async function clearVoterCorrection(id: number): Promise<CorrectionMap> {
  const map = await loadCorrections();
  delete map[id];
  await saveCorrections(map);
  return map;
}

export function mergeCorrectionMaps(base: CorrectionMap, incoming: CorrectionMap): CorrectionMap {
  const out = { ...base };
  for (const [key, patch] of Object.entries(incoming)) {
    const id = Number(key);
    if (!Number.isFinite(id) || !patch) continue;
    out[id] = { ...(out[id] ?? {}), ...patch };
  }
  return out;
}

export function applyCorrections(voters: Voter[], map: CorrectionMap): Voter[] {
  if (!Object.keys(map).length) return voters;
  return voters.map((voter) => mergeOne(voter, map[voter.id]));
}

function mergeOne(voter: Voter, patch: VoterNameCorrection | undefined): Voter {
  if (!patch) return voter;
  const nameTe = patch.nameTe ?? voter.nameTe;
  const nameEn = patch.nameEn ?? voter.nameEn;
  const relationNameTe = patch.relationNameTe ?? voter.relationNameTe;
  const relationNameEn = patch.relationNameEn ?? voter.relationNameEn;
  const alive = patch.alive ?? voter.alive;
  const phone = patch.phone !== undefined ? patch.phone : voter.phone;
  if (
    nameTe === voter.nameTe &&
    nameEn === voter.nameEn &&
    relationNameTe === voter.relationNameTe &&
    relationNameEn === voter.relationNameEn &&
    alive === voter.alive &&
    phone === voter.phone
  ) {
    return voter;
  }
  return {
    ...voter,
    nameTe,
    nameEn,
    relationNameTe,
    relationNameEn,
    alive,
    phone: phone?.trim() ? phone.trim() : undefined,
    nameKey: looseKey(nameTe),
    relationKey: looseKey(relationNameTe),
  };
}
