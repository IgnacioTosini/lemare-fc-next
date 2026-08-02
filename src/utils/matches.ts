import type { Match, MatchLocation, MatchStatus } from "@/types";

export const TEAM_TIME_ZONE = "America/Argentina/Buenos_Aires";

export const MATCH_STATUS_LABELS: Record<MatchStatus, string> = {
  SCHEDULED: "Programado",
  PLAYED: "Finalizado",
  CANCELLED: "Cancelado",
};

export const MATCH_LOCATION_LABELS: Record<MatchLocation, string> = {
  HOME: "Local",
  AWAY: "Visitante",
  NEUTRAL: "Cancha neutral",
};

export function normalizeIntlSpaces(value: string) {
  return value.replace(/[\u00a0\u202f]/g, " ");
}

export function formatTeamDate(
  value: string | Date,
  options: Intl.DateTimeFormatOptions,
  timeZone = TEAM_TIME_ZONE,
) {
  return normalizeIntlSpaces(new Intl.DateTimeFormat("es-AR", { ...options, timeZone }).format(new Date(value)));
}

export function capitalizeLabel(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function getMatchResultLabel(match: Match) {
  if (match.status !== "PLAYED") return MATCH_STATUS_LABELS[match.status];
  return `${match.goalsFor ?? 0} - ${match.goalsAgainst ?? 0}`;
}

export function getMatchOutcome(match: Match) {
  if (match.status !== "PLAYED") return null;
  const goalsFor = match.goalsFor ?? 0;
  const goalsAgainst = match.goalsAgainst ?? 0;
  if (goalsFor > goalsAgainst) return { label: "Victoria", tone: "win" } as const;
  if (goalsFor < goalsAgainst) return { label: "Derrota", tone: "loss" } as const;
  return { label: "Empate", tone: "draw" } as const;
}
