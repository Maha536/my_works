import { z } from "zod";

export const nearbyPlaceSchema = z.object({
  category: z.enum([
    "DEVOTIONAL",
    "BANK",
    "SHOP",
    "WINE_SHOP",
    "SCHOOL",
    "MOVIE_THEATER",
    "BUS_STAND",
    "BUS_ROUTE",
    "OTHER",
  ]),
  nameEn: z.string().min(2).max(160),
  nameTe: z.string().max(160).optional(),
  phone: z.string().max(40).optional(),
  address: z.string().max(300).optional(),
  description: z.string().max(2000).optional(),
  distanceLabel: z.string().max(120).optional(),
  websiteUrl: z.string().url().max(500).optional().or(z.literal("")),
  photoUrl: z.string().max(500).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
  published: z.boolean().optional(),
});