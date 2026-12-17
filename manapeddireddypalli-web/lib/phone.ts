import { z } from "zod";

/** Accepts +country formats; 10–15 digits after stripping spaces/dashes. */
export const phoneSchema = z
  .string()
  .trim()
  .min(8, "Phone number is too short")
  .refine((value) => {
    const digits = value.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) return false;
    if (value.startsWith("+")) return true;
    // India local mobile without +91
    if (/^[6-9]\d{9}$/.test(digits)) return true;
    return digits.length >= 10;
  }, "Use + country code (e.g. +91 98765 43210) or a valid 10-digit India mobile");

export function formatPhoneDisplay(phone: string): string {
  const trimmed = phone.trim();
  if (trimmed.startsWith("+")) return trimmed;
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10) return `+91 ${digits}`;
  return trimmed;
}