import { beforeEach, describe, expect, it, vi } from "vitest";

const matchMocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  revalidatePath: vi.fn(),
  findMany: vi.fn(),
  findFirst: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  statFindMany: vi.fn(),
  statUpsert: vi.fn(),
  statDeleteMany: vi.fn(),
  statCreateMany: vi.fn(),
  transaction: vi.fn(),
}));

vi.mock("@/lib/adminAuth", () => ({ requireAdminSession: matchMocks.requireAdmin }));
vi.mock("next/cache", () => ({ revalidatePath: matchMocks.revalidatePath }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    match: {
      findMany: matchMocks.findMany,
      findFirst: matchMocks.findFirst,
      create: matchMocks.create,
      update: matchMocks.update,
      delete: matchMocks.delete,
    },
    playerMatchStat: {
      findMany: matchMocks.statFindMany,
      upsert: matchMocks.statUpsert,
      deleteMany: matchMocks.statDeleteMany,
      createMany: matchMocks.statCreateMany,
      delete: vi.fn(),
    },
    $transaction: matchMocks.transaction,
  },
}));

import {
  createMatchAction,
  getMatchesAction,
  getPlayerStatsAction,
  replaceMatchStatsAction,
} from "./matchActions";

const record = {
  id: 8,
  opponentName: "Rival E2E",
  date: new Date("2026-09-10T23:00:00.000Z"),
  location: "HOME" as const,
  status: "SCHEDULED" as const,
  goalsFor: null,
  goalsAgainst: null,
  notes: null,
  playerStats: [],
  createdAt: new Date("2026-08-01T00:00:00.000Z"),
  updatedAt: new Date("2026-08-01T00:00:00.000Z"),
};

describe("acciones de partidos", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    matchMocks.requireAdmin.mockResolvedValue(undefined);
  });

  it("rechaza rangos inválidos sin consultar Prisma", async () => {
    expect(await getMatchesAction({ from: "ayer" })).toEqual({ success: false, error: "El rango de fechas no es válido." });
    expect(matchMocks.findMany).not.toHaveBeenCalled();
  });

  it("crea y serializa un partido autorizado", async () => {
    matchMocks.create.mockResolvedValue(record);
    const input = {
      opponentName: "Rival E2E",
      date: "2026-09-10T23:00:00.000Z",
      location: "HOME" as const,
      status: "SCHEDULED" as const,
      goalsFor: null,
      goalsAgainst: null,
      notes: null,
    };

    const result = await createMatchAction(input);

    expect(result).toMatchObject({ success: true, data: { id: 8, date: input.date, playerStats: [] } });
    expect(matchMocks.requireAdmin).toHaveBeenCalledOnce();
    expect(matchMocks.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ opponentName: "Rival E2E", date: new Date(input.date) }),
    }));
    expect(matchMocks.revalidatePath).toHaveBeenCalledWith("/partidos");
  });

  it("no escribe un partido con marcador incoherente", async () => {
    const result = await createMatchAction({
      opponentName: "Rival",
      date: "2026-09-10T23:00:00.000Z",
      location: "AWAY",
      status: "SCHEDULED",
      goalsFor: 2,
      goalsAgainst: 1,
      notes: null,
    });

    expect(result).toEqual({ success: false, error: "Revisa los datos del partido." });
    expect(matchMocks.create).not.toHaveBeenCalled();
  });

  it("agrega estadísticas de un jugador", async () => {
    matchMocks.statFindMany.mockResolvedValue([
      { goals: 2, assists: 1, played: true, yellowCards: 1, redCards: 0, minutesPlayed: 70 },
      { goals: 1, assists: 2, played: false, yellowCards: 0, redCards: 1, minutesPlayed: null },
    ]);

    expect(await getPlayerStatsAction(4)).toEqual({
      success: true,
      data: { goals: 3, assists: 3, matchesPlayed: 1, yellowCards: 1, redCards: 1, minutesPlayed: 70 },
    });
  });

  it("no reemplaza una planilla si una fila es inválida", async () => {
    const result = await replaceMatchStatsAction(8, [{ playerId: 0 }]);
    expect(result.success).toBe(false);
    expect(matchMocks.transaction).not.toHaveBeenCalled();
  });
});
