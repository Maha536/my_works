import { z } from "zod";

export const winnerBodySchema = z.object({
  category: z.enum(["RANGOLI", "LOTTERY", "CRICKET"]),
  rank: z.number().int().min(1).max(99),
  nameEn: z.string().min(2).max(120),
  nameTe: z.string().max(120).optional(),
  prize: z.string().max(200).optional(),
  photoUrl: z.string().max(500).optional(),
  note: z.string().max(500).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  published: z.boolean().optional(),
});