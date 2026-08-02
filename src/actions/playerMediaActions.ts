"use server";

import { requireAdminSession } from "@/lib/adminAuth";
import {
  createPlayerUploadSignature,
  deletePlayerImages,
  deletePlayerVideo,
} from "@/lib/cloudinary";
import type { ActionResult } from "@/types";
import type {
  DirectPlayerMediaUpload,
  PlayerMediaResourceType,
  PlayerMediaUploadSignature,
} from "@/types/playerMediaUpload";
import { z } from "zod";

const uploadSchema = z.object({
  publicId: z.string().trim().min(1).max(500),
  format: z.string().trim().min(1).max(20).optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  duration: z.number().nonnegative().optional(),
  bytes: z.number().int().nonnegative(),
});

const discardSchema = z.object({
  images: z.array(uploadSchema).max(5).default([]),
  video: uploadSchema.nullable().default(null),
});

export async function getPlayerMediaUploadSignatureAction(
  resourceType: PlayerMediaResourceType,
): Promise<ActionResult<PlayerMediaUploadSignature>> {
  try {
    await requireAdminSession();
    if (resourceType !== "image" && resourceType !== "video") {
      return { success: false, error: "El tipo de archivo no es válido." };
    }
    return { success: true, data: createPlayerUploadSignature(resourceType) };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "No se pudo preparar la subida.",
    };
  }
}

export async function discardPlayerMediaUploadsAction(input: {
  images: DirectPlayerMediaUpload[];
  video: DirectPlayerMediaUpload | null;
}): Promise<ActionResult<true>> {
  try {
    await requireAdminSession();
    const parsed = discardSchema.safeParse(input);
    if (!parsed.success) return { success: false, error: "Los archivos a descartar no son válidos." };

    await Promise.all([
      deletePlayerImages(parsed.data.images.map((image) => image.publicId)),
      deletePlayerVideo(parsed.data.video?.publicId),
    ]);
    return { success: true, data: true };
  } catch (error) {
    console.error("[player-media] No se pudieron descartar los archivos temporales.", error);
    return { success: false, error: "No se pudieron limpiar los archivos temporales." };
  }
}
