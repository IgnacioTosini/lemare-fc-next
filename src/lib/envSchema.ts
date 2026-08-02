import { z } from "zod";

const secret = (name: string, minimum: number) => z.string({
  required_error: `${name} es requerida.`,
}).trim().min(minimum, `${name} debe tener al menos ${minimum} caracteres.`);

export const productionEnvironmentSchema = z.object({
  DATABASE_URL: z.string().trim().refine(
    (value) => /^postgres(?:ql)?:\/\//.test(value),
    "DATABASE_URL debe ser una URL de PostgreSQL.",
  ),
  NEXT_PUBLIC_SITE_URL: z.string().url().refine(
    (value) => new URL(value).protocol === "https:",
    "NEXT_PUBLIC_SITE_URL debe usar HTTPS.",
  ),
  ADMIN_ACCESS_KEY: secret("ADMIN_ACCESS_KEY", 12),
  ADMIN_SESSION_SECRET: secret("ADMIN_SESSION_SECRET", 32),
  CLOUDINARY_CLOUD_NAME: z.string().trim().min(1, "CLOUDINARY_CLOUD_NAME es requerida."),
  CLOUDINARY_API_KEY: secret("CLOUDINARY_API_KEY", 4),
  CLOUDINARY_API_SECRET: secret("CLOUDINARY_API_SECRET", 8),
  CLOUDINARY_IMAGE_FOLDER: z.string().trim().min(1),
  CLOUDINARY_VIDEO_FOLDER: z.string().trim().min(1),
  YOUTUBE_API_KEY: secret("YOUTUBE_API_KEY", 10),
});

export function validateProductionEnvironment(environment: NodeJS.ProcessEnv) {
  return productionEnvironmentSchema.safeParse(environment);
}
