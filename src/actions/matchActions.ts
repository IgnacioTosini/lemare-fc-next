"use server";

import { Prisma } from "@/generated/prisma/client";
import { requireAdminSession } from "@/lib/adminAuth";
import { prisma } from "@/lib/prisma";
import { dateRangeSchema, matchInputSchema, playerMatchStatInputSchema } from "@/schemas/actionSchemas";
import type { ActionResult, Match, MatchInput, MatchStatus, PlayerMatchStat, PlayerStats, TeamPlayerStats } from "@/types";
import { revalidatePath } from "next/cache";

const matchInclude = {
  playerStats: {
    include: {
      player: { select: { id: true, name: true, number: true } },
    },
    orderBy: { player: { name: "asc" } },
  },
} satisfies Prisma.MatchInclude;

type MatchRecord = Prisma.MatchGetPayload<{ include: typeof matchInclude }>;
type PublicMatchRecord = Prisma.MatchGetPayload<Record<string, never>>;

function serializePlayerStat(stat: MatchRecord["playerStats"][number]): PlayerMatchStat {
  return {
    id: stat.id,
    playerId: stat.playerId,
    matchId: stat.matchId,
    goals: stat.goals,
    assists: stat.assists,
    yellowCards: stat.yellowCards,
    redCards: stat.redCards,
    minutesPlayed: stat.minutesPlayed,
    started: stat.started,
    played: stat.played,
    player: stat.player,
  };
}

function serializeMatch(match: MatchRecord): Match {
  return {
    id: match.id,
    opponentName: match.opponentName,
    date: match.date.toISOString(),
    location: match.location,
    status: match.status,
    goalsFor: match.goalsFor,
    goalsAgainst: match.goalsAgainst,
    notes: match.notes,
    playerStats: match.playerStats.map(serializePlayerStat),
    createdAt: match.createdAt.toISOString(),
    updatedAt: match.updatedAt.toISOString(),
  };
}

function serializePublicMatch(match: PublicMatchRecord): Match {
  return {
    id: match.id,
    opponentName: match.opponentName,
    date: match.date.toISOString(),
    location: match.location,
    status: match.status,
    goalsFor: match.goalsFor,
    goalsAgainst: match.goalsAgainst,
    notes: match.notes,
    playerStats: [],
    createdAt: match.createdAt.toISOString(),
    updatedAt: match.updatedAt.toISOString(),
  };
}

function errorResult<T>(error: unknown): ActionResult<T> {
  return {
    success: false,
    error: error instanceof Error ? error.message : "Ocurrió un error inesperado.",
  };
}

function revalidateMatchRoutes() {
  revalidatePath("/");
  revalidatePath("/partidos");
  revalidatePath("/plantel");
}

export async function getMatchesAction(filters?: {
  from?: string;
  to?: string;
  status?: MatchStatus;
}): Promise<ActionResult<Match[]>> {
  try {
    const range = dateRangeSchema.safeParse(filters ?? {});
    if (!range.success) return { success: false, error: "El rango de fechas no es válido." };

    const matches = await prisma.match.findMany({
      where: {
        status: filters?.status,
        date: {
          gte: range.data.from ? new Date(range.data.from) : undefined,
          lte: range.data.to ? new Date(range.data.to) : undefined,
        },
      },
      include: matchInclude,
      orderBy: { date: "desc" },
    });
    return { success: true, data: matches.map(serializeMatch) };
  } catch (error) {
    return errorResult(error);
  }
}

export async function getPublicMatchesAction(): Promise<ActionResult<Match[]>> {
  try {
    const matches = await prisma.match.findMany({ orderBy: { date: "desc" } });
    return { success: true, data: matches.map(serializePublicMatch) };
  } catch (error) {
    return errorResult(error);
  }
}

export async function getNextMatchAction(): Promise<ActionResult<Match | null>> {
  try {
    const match = await prisma.match.findFirst({
      where: { status: "SCHEDULED", date: { gte: new Date() } },
      orderBy: { date: "asc" },
    });
    return { success: true, data: match ? serializePublicMatch(match) : null };
  } catch (error) {
    return errorResult(error);
  }
}

export async function createMatchAction(input: MatchInput): Promise<ActionResult<Match>> {
  try {
    await requireAdminSession();
    const parsed = matchInputSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Revisa los datos del partido." };
    }

    const match = await prisma.match.create({
      data: {
        ...parsed.data,
        date: new Date(parsed.data.date),
        goalsFor: parsed.data.goalsFor ?? null,
        goalsAgainst: parsed.data.goalsAgainst ?? null,
        notes: parsed.data.notes ?? null,
      },
      include: matchInclude,
    });
    revalidateMatchRoutes();
    return { success: true, data: serializeMatch(match) };
  } catch (error) {
    return errorResult(error);
  }
}

export async function updateMatchAction(matchId: number, input: MatchInput): Promise<ActionResult<Match>> {
  try {
    await requireAdminSession();
    const parsed = matchInputSchema.safeParse(input);
    if (!parsed.success) {
      return { success: false, error: "Revisa los datos del partido." };
    }

    const match = await prisma.match.update({
      where: { id: matchId },
      data: {
        ...parsed.data,
        date: new Date(parsed.data.date),
        goalsFor: parsed.data.goalsFor ?? null,
        goalsAgainst: parsed.data.goalsAgainst ?? null,
        notes: parsed.data.notes ?? null,
      },
      include: matchInclude,
    });
    revalidateMatchRoutes();
    return { success: true, data: serializeMatch(match) };
  } catch (error) {
    return errorResult(error);
  }
}

export async function deleteMatchAction(matchId: number): Promise<ActionResult<{ id: number }>> {
  try {
    await requireAdminSession();
    await prisma.match.delete({ where: { id: matchId } });
    revalidateMatchRoutes();
    return { success: true, data: { id: matchId } };
  } catch (error) {
    return errorResult(error);
  }
}

export async function upsertPlayerMatchStatAction(input: unknown): Promise<ActionResult<PlayerMatchStat>> {
  try {
    await requireAdminSession();
    const parsed = playerMatchStatInputSchema.safeParse(input);
    if (!parsed.success) return { success: false, error: "Revisa las estadísticas del jugador." };

    const { playerId, matchId, ...stats } = parsed.data;
    const saved = await prisma.playerMatchStat.upsert({
      where: { playerId_matchId: { playerId, matchId } },
      create: { playerId, matchId, ...stats },
      update: stats,
      include: { player: { select: { id: true, name: true, number: true } } },
    });
    revalidateMatchRoutes();
    return {
      success: true,
      data: {
        id: saved.id,
        playerId: saved.playerId,
        matchId: saved.matchId,
        goals: saved.goals,
        assists: saved.assists,
        yellowCards: saved.yellowCards,
        redCards: saved.redCards,
        minutesPlayed: saved.minutesPlayed,
        started: saved.started,
        played: saved.played,
        player: saved.player,
      },
    };
  } catch (error) {
    return errorResult(error);
  }
}

export async function replaceMatchStatsAction(matchId: number, inputs: unknown[]): Promise<ActionResult<number>> {
  try {
    await requireAdminSession();
    const parsed = inputs.map((input) => playerMatchStatInputSchema.safeParse({
      ...(typeof input === "object" && input !== null ? input : {}),
      matchId,
    }));
    if (parsed.some((result) => !result.success)) {
      return { success: false, error: "Hay estadísticas de jugadores con datos inválidos." };
    }

    const stats = parsed.map((result) => result.success ? result.data : neverValue());
    await prisma.$transaction([
      prisma.playerMatchStat.deleteMany({ where: { matchId } }),
      prisma.playerMatchStat.createMany({ data: stats }),
    ]);
    revalidateMatchRoutes();
    return { success: true, data: stats.length };
  } catch (error) {
    return errorResult(error);
  }
}

function neverValue(): never {
  throw new Error("Resultado de validación inesperado.");
}

export async function deletePlayerMatchStatAction(playerId: number, matchId: number): Promise<ActionResult<true>> {
  try {
    await requireAdminSession();
    await prisma.playerMatchStat.delete({
      where: { playerId_matchId: { playerId, matchId } },
    });
    revalidateMatchRoutes();
    return { success: true, data: true };
  } catch (error) {
    return errorResult(error);
  }
}

export async function getPlayerStatsAction(
  playerId: number,
  range?: { from?: string; to?: string },
): Promise<ActionResult<PlayerStats>> {
  try {
    const parsedRange = dateRangeSchema.safeParse(range ?? {});
    if (!parsedRange.success) return { success: false, error: "El rango de fechas no es válido." };

    const stats = await prisma.playerMatchStat.findMany({
      where: {
        playerId,
        match: {
          date: {
            gte: parsedRange.data.from ? new Date(parsedRange.data.from) : undefined,
            lte: parsedRange.data.to ? new Date(parsedRange.data.to) : undefined,
          },
        },
      },
    });

    const totals = stats.reduce<PlayerStats>((total, stat) => ({
      goals: total.goals + stat.goals,
      assists: total.assists + stat.assists,
      matchesPlayed: total.matchesPlayed + (stat.played ? 1 : 0),
      yellowCards: total.yellowCards + stat.yellowCards,
      redCards: total.redCards + stat.redCards,
      minutesPlayed: total.minutesPlayed + (stat.minutesPlayed ?? 0),
    }), {
      goals: 0,
      assists: 0,
      matchesPlayed: 0,
      yellowCards: 0,
      redCards: 0,
      minutesPlayed: 0,
    });

    return { success: true, data: totals };
  } catch (error) {
    return errorResult(error);
  }
}

export async function getTeamStatsAction(
  range?: { from?: string; to?: string },
): Promise<ActionResult<TeamPlayerStats[]>> {
  try {
    const parsedRange = dateRangeSchema.safeParse(range ?? {});
    if (!parsedRange.success) return { success: false, error: "El rango de fechas no es válido." };

    const stats = await prisma.playerMatchStat.findMany({
      where: {
        match: {
          date: {
            gte: parsedRange.data.from ? new Date(parsedRange.data.from) : undefined,
            lte: parsedRange.data.to ? new Date(parsedRange.data.to) : undefined,
          },
        },
      },
      include: { player: { select: { id: true, name: true, number: true } } },
    });

    const totals = new Map<number, TeamPlayerStats>();
    for (const stat of stats) {
      const current = totals.get(stat.playerId) ?? {
        playerId: stat.playerId,
        name: stat.player.name,
        number: stat.player.number,
        goals: 0,
        assists: 0,
        matchesPlayed: 0,
        yellowCards: 0,
        redCards: 0,
        minutesPlayed: 0,
      };
      current.goals += stat.goals;
      current.assists += stat.assists;
      current.matchesPlayed += stat.played ? 1 : 0;
      current.yellowCards += stat.yellowCards;
      current.redCards += stat.redCards;
      current.minutesPlayed += stat.minutesPlayed ?? 0;
      totals.set(stat.playerId, current);
    }

    return {
      success: true,
      data: [...totals.values()].sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.name.localeCompare(b.name)),
    };
  } catch (error) {
    return errorResult(error);
  }
}
