import { z } from "zod";
import type { CountUnit, RegistrationMode } from "@prisma/client";

export const adminEventBodySchema = z.object({
  nameEn: z.string().min(2).max(120),
  nameTe: z.string().max(120).optional(),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers, and hyphens"),
  description: z.string().max(2000).optional(),
  dateIst: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  timeIst: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
  registrationMode: z.enum(["none", "interest", "self", "admin_only"]),
  sortOrder: z.number().int().min(0).max(999).optional(),
  published: z.boolean().optional(),
  imageUrl: z.string().max(500).optional().or(z.literal("")),
});

export type AdminEventBody = z.infer<typeof adminEventBodySchema>;

export function defaultsForMode(mode: RegistrationMode): {
  schemaKey: string;
  countUnit: CountUnit;
  requiresApproval: boolean;
} {
  switch (mode) {
    case "self":
      return { schemaKey: "rangoli_pair", countUnit: "pairs", requiresApproval: true };
    case "interest":
      return { schemaKey: "lottery_interest", countUnit: "persons", requiresApproval: true };
    case "admin_only":
      return { schemaKey: "lottery_person", countUnit: "persons", requiresApproval: false };
    default:
      return { schemaKey: "info_only", countUnit: "persons", requiresApproval: false };
  }
}