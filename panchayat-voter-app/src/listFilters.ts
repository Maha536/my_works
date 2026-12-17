import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Gender, Voter } from "./types";

export type LivingFilter = "alive" | "deceased" | "all";
export type GenderFilter = "all" | "male" | "female";

export type ListFilters = {
  living: LivingFilter;
  /** null = all wards */
  ward: number | null;
  gender: GenderFilter;
};

export const DEFAULT_LIST_FILTERS: ListFilters = {
  living: "alive",
  ward: null,
  gender: "all",
};

const STORAGE_KEY = "listFilters";

export async function loadListFilters(): Promise<ListFilters> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as ListFilters;
      if (parsed?.living && parsed.gender) {
        return {
          living: parsed.living,
          ward: typeof parsed.ward === "number" ? parsed.ward : null,
          gender: parsed.gender,
        };
      }
    } catch {
      /* fall through */
    }
  }
  const legacy = await AsyncStorage.getItem("hideDeceased");
  if (legacy === "0") return { ...DEFAULT_LIST_FILTERS, living: "all" };
  return DEFAULT_LIST_FILTERS;
}

export async function saveListFilters(filters: ListFilters): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
  await AsyncStorage.setItem("hideDeceased", filters.living === "alive" ? "1" : "0");
}

export function filtersActive(filters: ListFilters): boolean {
  return (
    filters.living !== DEFAULT_LIST_FILTERS.living ||
    filters.ward !== DEFAULT_LIST_FILTERS.ward ||
    filters.gender !== DEFAULT_LIST_FILTERS.gender
  );
}

export function applyListFilters(voters: Voter[], filters: ListFilters, lockWard?: number): Voter[] {
  let out = voters;
  if (lockWard != null) {
    out = out.filter((v) => v.ward === lockWard);
  } else if (filters.ward != null) {
    out = out.filter((v) => v.ward === filters.ward);
  }
  if (filters.living === "alive") out = out.filter((v) => v.alive);
  else if (filters.living === "deceased") out = out.filter((v) => !v.alive);
  if (filters.gender !== "all") {
    out = out.filter((v) => v.gender === (filters.gender as Gender));
  }
  return out;
}
