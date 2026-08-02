import { describe, expect, it } from "vitest";
import type { Match } from "@/types";
import {
  capitalizeLabel,
  formatTeamDate,
  getMatchOutcome,
  getMatchResultLabel,
  MATCH_LOCATION_LABELS,
  MATCH_STATUS_LABELS,
} from "./matches";

function createMatch(overrides: Partial<Match> = {}): Match {
  return {
    id: 1,
    opponentName: "Team Balanza",
    date: "2026-08-28T15:00:00.000Z",
    location: "HOME",
    status: "PLAYED",
    goalsFor: 2,
    goalsAgainst: 1,
    notes: null,
    playerStats: [],
    createdAt: "2026-08-01T00:00:00.000Z",
    updatedAt: "2026-08-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("formatos de partidos", () => {
  it("usa la zona horaria del equipo", () => {
    expect(formatTeamDate("2026-08-28T15:00:00.000Z", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })).toBe("12:00");
  });

  it("expone etiquetas consistentes", () => {
    expect(MATCH_STATUS_LABELS.CANCELLED).toBe("Cancelado");
    expect(MATCH_LOCATION_LABELS.NEUTRAL).toBe("Cancha neutral");
    expect(capitalizeLabel("viernes")).toBe("Viernes");
  });
});

describe("resultado de partidos", () => {
  it("calcula victoria, derrota y empate", () => {
    expect(getMatchOutcome(createMatch())).toEqual({ label: "Victoria", tone: "win" });
    expect(getMatchOutcome(createMatch({ goalsFor: 0, goalsAgainst: 1 }))).toEqual({ label: "Derrota", tone: "loss" });
    expect(getMatchOutcome(createMatch({ goalsFor: 1, goalsAgainst: 1 }))).toEqual({ label: "Empate", tone: "draw" });
  });

  it("muestra el marcador solo en partidos jugados", () => {
    expect(getMatchResultLabel(createMatch())).toBe("2 - 1");
    expect(getMatchResultLabel(createMatch({ status: "SCHEDULED", goalsFor: null, goalsAgainst: null }))).toBe("Programado");
  });
});
