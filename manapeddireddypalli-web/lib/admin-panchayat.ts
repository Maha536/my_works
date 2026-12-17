import { z } from "zod";
import { defaultSortOrderForOfficeRole } from "@/lib/panchayat";
import type { PanchayatOfficeRole } from "@prisma/client";

export const officeMemberSchema = z.object({
  nameEn: z.string().min(2).max(120),
  nameTe: z.string().max(120).optional(),
  role: z.enum(["SECRETARY", "VRO", "VRA", "WELFARE_ASSOCIATE", "RBK", "OTHER"]),
  phone: z.string().max(40).optional(),
  email: z.string().email().max(120).optional().or(z.literal("")),
  photoUrl: z.string().max(500).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  published: z.boolean().optional(),
});

export const localOfficialSchema = z.object({
  role: z.enum(["SARPANCH", "WARD_MEMBER"]),
  wardNumber: z.number().int().min(1).max(10).optional(),
  nameEn: z.string().min(2).max(120),
  nameTe: z.string().max(120).optional(),
  phone: z.string().max(40).optional(),
  email: z.string().email().max(120).optional().or(z.literal("")),
  photoUrl: z.string().max(500).optional(),
  published: z.boolean().optional(),
});

export function sortOrderForOfficeBody(role: PanchayatOfficeRole, sortOrder?: number): number {
  return sortOrder ?? defaultSortOrderForOfficeRole(role);
}