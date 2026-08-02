import { z } from "zod";
import { Position } from "@/types/positions";
import { SocialMediaType } from "@/types/socialMedia";

const nullableText = z.string().trim().max(2000).nullable().optional();

const birthDateSchema = z.string()
  .min(1, "La fecha de nacimiento es requerida.")
  .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha de nacimiento no es válida.")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "La fecha de nacimiento no es válida.")
  .refine((value) => {
    const birthDate = new Date(`${value}T00:00:00.000Z`);
    const minimumDate = new Date();
    minimumDate.setUTCFullYear(minimumDate.getUTCFullYear() - 16);
    return birthDate <= minimumDate;
  }, "La edad mínima es 16 años.");

export const playerInputSchema = z.object({
  name: z.string().trim().min(3, "El nombre debe tener al menos 3 caracteres.").max(120, "El nombre no puede superar los 120 caracteres."),
  number: z.number({ required_error: "El dorsal es requerido." }).int("El dorsal debe ser un entero.").min(1, "El dorsal debe ser mayor a 0.").max(99, "El dorsal debe ser menor a 100."),
  birthDate: birthDateSchema,
  country: z.string().trim().min(2, "El país debe tener al menos 2 caracteres.").max(80, "El país no puede superar los 80 caracteres."),
  height: z.number({ required_error: "La altura es requerida." }).min(1, "La altura mínima es 1.0 m.").max(2.5, "La altura máxima es 2.5 m."),
  position: z.nativeEnum(Position, { required_error: "La posición es requerida." }),
  description: nullableText,
  active: z.boolean().optional(),
  socialMedia: z.array(z.object({
    typeOfSocialMedia: z.nativeEnum(SocialMediaType),
    url: z.string().url("Ingresá un enlace válido.").max(500, "El enlace no puede superar los 500 caracteres."),
  })).max(Object.keys(SocialMediaType).length).default([]),
}).superRefine((value, context) => {
  const socialTypes = value.socialMedia.map((social) => social.typeOfSocialMedia);
  if (new Set(socialTypes).size !== socialTypes.length) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["socialMedia"],
      message: "No se puede repetir una red social.",
    });
  }
});

export const matchInputSchema = z.object({
  opponentName: z.string().trim().min(2).max(120),
  date: z.string().datetime(),
  location: z.enum(["HOME", "AWAY", "NEUTRAL"]),
  status: z.enum(["SCHEDULED", "PLAYED", "CANCELLED"]).default("SCHEDULED"),
  goalsFor: z.number().int().min(0).nullable().optional(),
  goalsAgainst: z.number().int().min(0).nullable().optional(),
  notes: nullableText,
}).superRefine((value, context) => {
  const hasCompleteScore = value.goalsFor !== null
    && value.goalsFor !== undefined
    && value.goalsAgainst !== null
    && value.goalsAgainst !== undefined;

  if (value.status === "PLAYED" && !hasCompleteScore) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["goalsFor"], message: "Un partido jugado debe tener resultado." });
  }
  if (value.status !== "PLAYED" && (value.goalsFor != null || value.goalsAgainst != null)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["goalsFor"], message: "Solo los partidos jugados pueden tener resultado." });
  }
});

export const playerMatchStatInputSchema = z.object({
  playerId: z.number().int().positive(),
  matchId: z.number().int().positive(),
  goals: z.number().int().min(0).default(0),
  assists: z.number().int().min(0).default(0),
  yellowCards: z.number().int().min(0).default(0),
  redCards: z.number().int().min(0).default(0),
  minutesPlayed: z.number().int().min(0).max(300).nullable().optional(),
  started: z.boolean().default(false),
  played: z.boolean().default(true),
});

export const dateRangeSchema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
});
