import { File, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import type { RollMeta, Voter } from "./types";

function asFileUri(pathOrUri: string): string {
  if (pathOrUri.startsWith("file:") || pathOrUri.startsWith("content:")) return pathOrUri;
  return `file://${pathOrUri.startsWith("/") ? pathOrUri : `/${pathOrUri}`}`;
}

function slug(text: string): string {
  const cleaned = text
    .trim()
    .replace(/[^\p{L}\p{N}\-_]+/gu, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return (cleaned || "voters").slice(0, 48);
}

/** Readable PDF name for share sheets and Downloads. */
export function buildPdfFileName(meta: RollMeta | undefined, subtitle: string, count: number): string {
  const panchayat = slug(meta?.panchayatEn || meta?.panchayatTe || "panchayat-voters");
  const scope = slug(subtitle);
  const day = new Date().toISOString().slice(0, 10);
  return `${panchayat}-${scope}-${count}voters-${day}.pdf`;
}

/** Cut-out slips: 5 columns × 10 rows = 50 voters per A4 page. */
const COLS = 5;
const ROWS = 10;
const BOXES_PER_PAGE = COLS * ROWS;
/** A4 at ~72 DPI (points). */
const A4_WIDTH = 595;
const A4_HEIGHT = 842;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Shrinks long English names so text fits the cut-out box without clipping. */
function nameEnFontSize(nameEn: string): number {
  const len = nameEn.trim().length;
  if (len <= 16) return 9;
  if (len <= 24) return 8;
  if (len <= 34) return 7;
  if (len <= 44) return 6;
  return 5.5;
}

function voterBoxHtml(v: Voter): string {
  const nameEn = (v.nameEn || v.nameTe).trim() || "—";
  const nameSize = nameEnFontSize(nameEn);
  return `<div class="voter-box">
    <div class="box-inner">
      <div class="box-meta">Serial ${v.id} · Ward ${v.ward}</div>
      <div class="box-name-en" style="font-size:${nameSize}pt">${escapeHtml(nameEn)}</div>
    </div>
  </div>`;
}

function voterPages(voters: Voter[], title: string, subtitle: string, headerMeta: string): string {
  const pages: string[] = [];
  for (let start = 0; start < voters.length; start += BOXES_PER_PAGE) {
    const slice = voters.slice(start, start + BOXES_PER_PAGE);
    const boxes = slice.map((v) => voterBoxHtml(v)).join("");
    const banner =
      start === 0
        ? `<div class="page-banner"><span class="banner-title">${escapeHtml(title)}</span> · ${escapeHtml(subtitle)} · ${headerMeta}</div>`
        : "";
    pages.push(`<div class="page-sheet">${banner}<div class="box-grid">${boxes}</div></div>`);
  }
  return pages.join("");
}

export function buildVoterListHtml(title: string, subtitle: string, voters: Voter[], meta?: RollMeta): string {
  const headerMeta = meta
    ? `${escapeHtml(meta.panchayatTe)} / ${escapeHtml(meta.panchayatEn)} · ${escapeHtml(meta.year)} · ${voters.length} · ${BOXES_PER_PAGE}/page`
    : `${voters.length}`;
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<style>
  @page { size: A4 portrait; margin: 4mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; height: 100%; }
  body { font-family: "Noto Sans", sans-serif; color: #000; }
  .page-sheet {
    width: 100%;
    height: 287mm;
    display: flex;
    flex-direction: column;
    page-break-after: always;
    break-after: page;
  }
  .page-banner {
    flex: 0 0 6mm;
    font-size: 5.5pt;
    line-height: 1.2;
    padding: 0.5mm 1mm 1mm;
    border-bottom: 0.5pt solid #888;
    color: #333;
  }
  .banner-title { font-weight: 700; }
  .box-grid {
    flex: 1 1 auto;
    display: flex;
    flex-wrap: wrap;
    align-content: stretch;
    width: 100%;
    min-height: 0;
  }
  .page-sheet:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  .voter-box {
    width: 20%;
    height: 10%;
    border: 0.7pt solid #000;
    padding: 0.5mm;
    overflow: hidden;
    page-break-inside: avoid;
    break-inside: avoid;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .box-inner {
    width: 100%;
    height: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 0.4mm;
    padding: 0.6mm;
  }
  .box-meta,
  .box-name-en {
    width: 100%;
    text-align: center;
    color: #000;
    word-wrap: break-word;
    overflow-wrap: anywhere;
    hyphens: auto;
    line-height: 1.12;
  }
  .box-meta {
    font-size: 6.5pt;
    font-weight: 700;
    flex: 0 0 auto;
  }
  .box-name-en {
    font-weight: 600;
    flex: 1 1 auto;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 0;
    max-height: 72%;
    padding: 0 0.4mm;
  }
</style>
</head>
<body>
  ${voterPages(voters, title, subtitle, headerMeta)}
</body>
</html>`;
}

export async function exportVotersToPdf(
  title: string,
  subtitle: string,
  voters: Voter[],
  meta?: RollMeta
): Promise<void> {
  if (voters.length === 0) throw new Error("empty");
  const html = buildVoterListHtml(title, subtitle, voters, meta);
  const result = await Print.printToFileAsync({
    html,
    width: A4_WIDTH,
    height: A4_HEIGHT,
    margins: { top: 8, bottom: 8, left: 8, right: 8 },
  });
  if (Platform.OS === "web") {
    await Print.printAsync({ html });
    return;
  }
  const canShare = await Sharing.isAvailableAsync();
  if (!canShare) throw new Error("share");
  const fileName = buildPdfFileName(meta, subtitle, voters.length);
  const dest = new File(Paths.cache, fileName);
  if (dest.exists) dest.delete();
  await new File(asFileUri(result.uri)).copy(dest, { overwrite: true });
  await Sharing.shareAsync(dest.uri, { mimeType: "application/pdf", dialogTitle: fileName });
}
