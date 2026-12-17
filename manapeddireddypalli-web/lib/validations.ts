import { z } from "zod";
import { phoneSchema } from "@/lib/phone";

export const profileSchema = z.object({
  phone: phoneSchema,
  nickname: z.string().trim().min(2, "Nickname is too short").max(30),
});

export const rangoliPayloadSchema = z.object({
  member1: z.object({ name: z.string().min(1), phone: phoneSchema }),
  member2: z.object({ name: z.string().min(1), phone: phoneSchema }),
  teamLabel: z.string().optional(),
});

const lotteryTicketSchema = z
  .string()
  .trim()
  .min(1, "Ticket number is required")
  .max(40, "Ticket number is too long");

export const lotteryPayloadSchema = z.object({
  name: z.string().min(1),
  phone: phoneSchema,
  ticketNumber: lotteryTicketSchema,
  locality: z.enum(["peddireddypalle", "brahmanapalle", "kothapalli"]),
  addressDetail: z.string().optional(),
});

export const lotteryInterestSchema = z.object({
  name: z.string().min(1),
  phone: phoneSchema,
  locality: z.enum(["peddireddypalle", "brahmanapalle", "kothapalli"]),
  ticketNumber: z.string().trim().max(40).optional(),
  note: z.string().optional(),
});

export const cricketInterestSchema = z.object({
  contactName: z.string().min(1),
  phone: phoneSchema,
  teamName: z.string().optional(),
  note: z.string().optional(),
});

const playerSchema = z.object({ name: z.string().min(1), phone: phoneSchema });

export const cricketPayloadSchema = z.object({
  teamName: z.string().min(1),
  players: z.array(playerSchema).length(12, "Exactly 12 players required"),
});