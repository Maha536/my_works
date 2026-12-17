export type Gender = "male" | "female" | "other" | "";
export type Relation = "father" | "husband" | "mother" | "other" | "";

export type Voter = {
  id: number;
  ward: number;
  nameTe: string;
  nameEn: string;
  relation: Relation;
  relationNameTe: string;
  relationNameEn: string;
  age: number | null;
  gender: Gender;
  house: string;
  epic: string;
  acNo: string;
  partNo: string;
  acSerial: string;
  acRef: string;
  nameKey: string;
  relationKey: string;
  /** false = deceased (excluded from search when filter on). */
  alive: boolean;
  /** Staff-entered; stored on device until roll/TSV adds phone column. */
  phone?: string;
};

export type RollMeta = {
  year: string;
  panchayatTe: string;
  panchayatEn: string;
  mandalTe: string;
  mandalEn: string;
  districtTe: string;
  districtEn: string;
  constituencyTe: string;
  constituencyEn: string;
  source: string;
};

export type Match = {
  voter: Voter;
  score: number;
  similar: boolean;
};
