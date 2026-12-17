import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { appVersionLabel } from "./appVersion";
import {
  loadCorrections,
  mergeCorrectionMaps,
  saveCorrections,
  type CorrectionMap,
  type VoterNameCorrection,
} from "./corrections";

const FORMAT = "panchayat-voter-edits";

export type DeviceEditsFile = {
  format: typeof FORMAT;
  version: 1;
  exportedAt: string;
  appVersion: string;
  corrections: Record<string, VoterNameCorrection>;
};

function asFileUri(pathOrUri: string): string {
  if (pathOrUri.startsWith("file:") || pathOrUri.startsWith("content:")) return pathOrUri;
  return `file://${pathOrUri.startsWith("/") ? pathOrUri : `/${pathOrUri}`}`;
}

function serialize(map: CorrectionMap): Record<string, VoterNameCorrection> {
  const out: Record<string, VoterNameCorrection> = {};
  for (const [id, patch] of Object.entries(map)) {
    if (!patch || !Object.keys(patch).length) continue;
    out[String(id)] = patch;
  }
  return out;
}

export function buildEditsPayload(map: CorrectionMap): DeviceEditsFile {
  return {
    format: FORMAT,
    version: 1,
    exportedAt: new Date().toISOString(),
    appVersion: appVersionLabel(),
    corrections: serialize(map),
  };
}

export async function shareDeviceEdits(map: CorrectionMap, panchayatLabel: string): Promise<void> {
  const payload = buildEditsPayload(map);
  if (!Object.keys(payload.corrections).length) throw new Error("empty");
  const day = payload.exportedAt.slice(0, 10);
  const slug = panchayatLabel.replace(/[^\p{L}\p{N}\-_]+/gu, "-").replace(/-+/g, "-").slice(0, 32) || "panchayat";
  const fileName = `${slug}-voter-edits-${day}.json`;
  const dest = new File(Paths.cache, fileName);
  if (dest.exists) dest.delete();
  dest.write(JSON.stringify(payload, null, 2));
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) throw new Error("share");
  await Sharing.shareAsync(dest.uri, {
    mimeType: "application/json",
    dialogTitle: fileName,
  });
}

function parseEditsFile(text: string): CorrectionMap {
  const parsed = JSON.parse(text) as DeviceEditsFile | CorrectionMap;
  let raw: Record<string, VoterNameCorrection>;
  if (parsed && typeof parsed === "object" && "format" in parsed && (parsed as DeviceEditsFile).format === FORMAT) {
    raw = (parsed as DeviceEditsFile).corrections;
  } else if (parsed && typeof parsed === "object") {
    raw = parsed as Record<string, VoterNameCorrection>;
  } else {
    throw new Error("invalid");
  }
  const map: CorrectionMap = {};
  for (const [key, patch] of Object.entries(raw)) {
    const id = Number(key);
    if (!Number.isFinite(id) || !patch) continue;
    map[id] = patch;
  }
  return map;
}

export async function importDeviceEditsFromUri(uri: string): Promise<CorrectionMap> {
  const incoming = new File(asFileUri(uri));
  const text = await incoming.text();
  const patch = parseEditsFile(text);
  if (!Object.keys(patch).length) throw new Error("empty");
  const merged = mergeCorrectionMaps(await loadCorrections(), patch);
  await saveCorrections(merged);
  return merged;
}
