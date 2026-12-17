import type { EditionWinner, WinnerCategory } from "@prisma/client";

export const winnerCategories: {
  category: WinnerCategory;
  title: string;
  titleTe: string;
}[] = [
  { category: "RANGOLI", title: "Rangoli", titleTe: "రంగోలి" },
  { category: "LOTTERY", title: "Lottery", titleTe: "లాటరీ" },
  { category: "CRICKET", title: "Cricket", titleTe: "క్రికెట్" },
];

export function rankLabel(rank: number): string {
  if (rank === 1) return "1st";
  if (rank === 2) return "2nd";
  if (rank === 3) return "3rd";
  return `${rank}th`;
}

export function groupWinnersByCategory(
  rows: EditionWinner[],
): Map<WinnerCategory, EditionWinner[]> {
  const map = new Map<WinnerCategory, EditionWinner[]>();
  for (const c of winnerCategories) {
    map.set(c.category, []);
  }
  for (const w of rows) {
    const list = map.get(w.category);
    if (list) list.push(w);
  }
  for (const [, list] of map) {
    list.sort((a, b) => a.rank - b.rank || a.sortOrder - b.sortOrder || a.nameEn.localeCompare(b.nameEn));
  }
  return map;
}