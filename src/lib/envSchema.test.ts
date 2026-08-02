import { describe, expect, it } from "vitest";
import { validateProductionEnvironment } from "./envSchema";

const validEnvironment = {
  DATABASE_URL: "postgresql://user:password@db.example.com:5432/lemare",
  NEXT_PUBLIC_SITE_URL: "https://lemare.example.com",
  ADMIN_ACCESS_KEY: "a-private-access-key",
  ADMIN_SESSION_SECRET: "a-session-secret-with-at-least-thirty-two-characters",
  CLOUDINARY_CLOUD_NAME: "lemare",
  CLOUDINARY_API_KEY: "123456",
  CLOUDINARY_API_SECRET: "cloudinary-secret",
  CLOUDINARY_IMAGE_FOLDER: "lemare-fc/players",
  CLOUDINARY_VIDEO_FOLDER: "lemare-fc/players/videos",
  YOUTUBE_API_KEY: "youtube-secret-key",
};

describe("entorno de producción", () => {
  it("acepta una configuración completa", () => {
    expect(validateProductionEnvironment(validEnvironment).success).toBe(true);
  });

  it("rechaza HTTP y secretos débiles", () => {
    const result = validateProductionEnvironment({
      ...validEnvironment,
      NEXT_PUBLIC_SITE_URL: "http://lemare.example.com",
      ADMIN_SESSION_SECRET: "short",
    });
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues.map((issue) => issue.path[0])).toEqual(
      expect.arrayContaining(["NEXT_PUBLIC_SITE_URL", "ADMIN_SESSION_SECRET"]),
    );
  });
});
