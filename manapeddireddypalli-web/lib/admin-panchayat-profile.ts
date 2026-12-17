import { z } from "zod";

export const panchayatProfileSchema = z.object({
  infoEn: z.string().max(4000).optional(),
  infoTe: z.string().max(4000).optional(),
  officeAddress: z.string().max(500).optional(),
  officeHours: z.string().max(200).optional(),
  mapLat: z.number().min(-90).max(90).optional().nullable(),
  mapLng: z.number().min(-180).max(180).optional().nullable(),
  mapPlaceName: z.string().max(300).optional(),
  mapEmbedUrl: z
    .string()
    .max(2000)
    .optional()
    .refine((v) => !v || v.startsWith("https://www.google.com/maps/embed"), {
      message: "Use a Google Maps embed URL (maps/embed?pb=…)",
    }),
});

export const panchayatImageSchema = z.object({
  imageUrl: z.string().min(1).max(500),
  caption: z.string().max(200).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  published: z.boolean().optional(),
});