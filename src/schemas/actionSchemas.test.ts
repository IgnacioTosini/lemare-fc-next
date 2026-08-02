import { describe, expect, it } from "vitest";
import { Position } from "@/types/positions";
import { SocialMediaType } from "@/types/socialMedia";
import { matchInputSchema, playerInputSchema } from "./actionSchemas";

function validPlayer() {
  const birthDate = new Date();
  birthDate.setUTCFullYear(birthDate.getUTCFullYear() - 20);

  return {
    name: "Ignacio Tosini",
    number: 7,
    birthDate: birthDate.toISOString().slice(0, 10),
    country: "Argentina",
    height: 1.78,
    position: Position.DELANTERO,
    description: null,
    active: true,
    socialMedia: [{
      typeOfSocialMedia: SocialMediaType.INSTAGRAM,
      url: "https://instagram.com/lemarefc",
    }],
  };
}

describe("playerInputSchema", () => {
  it("acepta un jugador completo", () => {
    expect(playerInputSchema.safeParse(validPlayer()).success).toBe(true);
  });

  it("rechaza dorsales y datos físicos faltantes", () => {
    const input = { ...validPlayer(), number: undefined, country: "", height: undefined, position: undefined };
    const result = playerInputSchema.safeParse(input);

    expect(result.success).toBe(false);
    if (result.success) return;

    const fields = result.error.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["number", "country", "height", "position"]));
  });

  it("exige una edad mínima de 16 años", () => {
    const birthDate = new Date();
    birthDate.setUTCFullYear(birthDate.getUTCFullYear() - 15);
    const result = playerInputSchema.safeParse({
      ...validPlayer(),
      birthDate: birthDate.toISOString().slice(0, 10),
    });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.some((issue) => issue.message === "La edad mínima es 16 años.")).toBe(true);
  });

  it("impide repetir una red social", () => {
    const social = {
      typeOfSocialMedia: SocialMediaType.INSTAGRAM,
      url: "https://instagram.com/lemarefc",
    };
    const result = playerInputSchema.safeParse({ ...validPlayer(), socialMedia: [social, social] });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.some((issue) => issue.path[0] === "socialMedia")).toBe(true);
  });
});

describe("matchInputSchema", () => {
  const scheduledMatch = {
    opponentName: "Team Balanza",
    date: "2026-08-28T15:00:00.000Z",
    location: "HOME" as const,
    status: "SCHEDULED" as const,
    goalsFor: null,
    goalsAgainst: null,
    notes: null,
  };

  it("acepta un partido programado sin resultado", () => {
    expect(matchInputSchema.safeParse(scheduledMatch).success).toBe(true);
  });

  it("exige resultado completo para un partido jugado", () => {
    const result = matchInputSchema.safeParse({ ...scheduledMatch, status: "PLAYED", goalsFor: 2 });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues[0].message).toBe("Un partido jugado debe tener resultado.");
  });

  it("rechaza resultados en partidos no jugados", () => {
    const result = matchInputSchema.safeParse({ ...scheduledMatch, goalsFor: 1, goalsAgainst: 0 });

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues[0].message).toBe("Solo los partidos jugados pueden tener resultado.");
  });
});
