import { describe, expect, it } from "vitest";
import type { Player } from "@/types";
import { Position } from "@/types/positions";
import { createPlayerFormValidator, type PlayerFormValues } from "./playerFormSchema";

const values: PlayerFormValues = {
  name: "Jugador Nuevo",
  number: 23,
  birthDate: "2000-01-01",
  country: "Argentina",
  height: 1.8,
  position: Position.DEFENSOR,
  description: "",
  socialMedia: [],
  images: [],
  presentationVideo: null,
  active: true,
};

function player(overrides: Partial<Player>): Player {
  return {
    id: 1,
    name: "Existente",
    number: 10,
    birthDate: "2000-01-01",
    age: 26,
    country: "Argentina",
    height: 1.8,
    position: Position.DELANTERO,
    description: null,
    active: true,
    images: [],
    presentationVideo: null,
    socialMedia: [],
    stats: { goals: 0, assists: 0, matchesPlayed: 0, yellowCards: 0, redCards: 0, minutesPlayed: 0 },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("createPlayerFormValidator", () => {
  it("acepta valores completos", () => {
    expect(createPlayerFormValidator([])(values)).toEqual({});
  });

  it("detecta nombre y dorsal duplicados", () => {
    const errors = createPlayerFormValidator([
      player({ name: "  JUGADOR nuevo ", number: 23 }),
    ])(values);
    expect(errors.name).toBe("El nombre del integrante ya existe.");
    expect(errors.number).toBe("El dorsal ya está asignado a otro integrante.");
  });

  it("no compara al jugador que se está editando", () => {
    expect(createPlayerFormValidator([player({ id: 7, name: values.name, number: values.number })], 7)(values)).toEqual({});
  });
});
