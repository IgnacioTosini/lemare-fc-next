"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminSession } from "@/lib/adminAuth";
import {
  buildAlbumStickerImageFromUpload,
  createAlbumStickerUploadSignature,
  deleteAlbumStickerImage,
  MAX_PLAYER_IMAGE_SIZE,
} from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import type { ActionResult, AlbumSticker, AlbumStickerInput } from "@/types";
import type { DirectPlayerMediaUpload, PlayerMediaUploadSignature } from "@/types/playerMediaUpload";
import { Position } from "@/types/positions";

const stickerInclude = {
  player: {
    select: { id: true, name: true, number: true, position: true, active: true },
  },
} satisfies Prisma.AlbumStickerInclude;

type StickerRecord = Prisma.AlbumStickerGetPayload<{ include: typeof stickerInclude }>;

const stickerIdSchema = z.number().int().positive();
const stickerInputSchema = z.object({
  playerId: z.number().int().positive(),
  title: z.string().trim().max(120).nullable().optional(),
  edition: z.string().trim().min(2).max(80),
  active: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
});
const directUploadSchema = z.object({
  publicId: z.string().trim().min(1).max(500),
  format: z.string().trim().min(1).max(20).optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  bytes: z.number().int().positive().max(MAX_PLAYER_IMAGE_SIZE),
});

function serializeSticker(sticker: StickerRecord): AlbumSticker {
  return {
    id: sticker.id,
    title: sticker.title,
    edition: sticker.edition,
    imageUrl: sticker.imageUrl,
    publicId: sticker.publicId,
    format: sticker.format ?? undefined,
    width: sticker.width ?? undefined,
    height: sticker.height ?? undefined,
    active: sticker.active,
    sortOrder: sticker.sortOrder,
    playerId: sticker.playerId,
    player: {
      ...sticker.player,
      position: sticker.player.position as Position | null,
    },
    createdAt: sticker.createdAt.toISOString(),
    updatedAt: sticker.updatedAt.toISOString(),
  };
}

function revalidateAlbumRoutes() {
  revalidatePath("/album");
  revalidatePath("/admin");
  revalidatePath("/sitemap.xml");
}

function errorResult<T>(error: unknown, fallback: string): ActionResult<T> {
  console.error("[album]", error);
  return {
    success: false,
    error: error instanceof Error && error.message.includes("sesión") ? error.message : fallback,
  };
}

export async function getAlbumStickersAction(): Promise<ActionResult<AlbumSticker[]>> {
  try {
    const stickers = await prisma.albumSticker.findMany({
      where: { active: true, player: { active: true } },
      include: stickerInclude,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return { success: true, data: stickers.map(serializeSticker) };
  } catch (error) {
    return errorResult(error, "No se pudo cargar el álbum.");
  }
}

export async function getAdminAlbumStickersAction(): Promise<ActionResult<AlbumSticker[]>> {
  try {
    await requireAdminSession();
    const stickers = await prisma.albumSticker.findMany({
      include: stickerInclude,
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return { success: true, data: stickers.map(serializeSticker) };
  } catch (error) {
    return errorResult(error, "No se pudieron cargar las figuritas.");
  }
}

export async function getAlbumStickerUploadSignatureAction(): Promise<ActionResult<PlayerMediaUploadSignature>> {
  try {
    await requireAdminSession();
    return { success: true, data: createAlbumStickerUploadSignature() };
  } catch (error) {
    return errorResult(error, "No se pudo preparar la subida de la figurita.");
  }
}

export async function discardAlbumStickerUploadAction(
  upload: DirectPlayerMediaUpload,
): Promise<ActionResult<true>> {
  try {
    await requireAdminSession();
    const parsed = directUploadSchema.safeParse(upload);
    if (!parsed.success) return { success: false, error: "La imagen a descartar no es válida." };
    await deleteAlbumStickerImage(parsed.data.publicId);
    return { success: true, data: true };
  } catch (error) {
    return errorResult(error, "No se pudo limpiar la imagen temporal.");
  }
}

export async function createAlbumStickerAction(
  input: AlbumStickerInput,
  upload: DirectPlayerMediaUpload,
): Promise<ActionResult<AlbumSticker>> {
  try {
    await requireAdminSession();
    const [parsedInput, parsedUpload] = [
      stickerInputSchema.safeParse(input),
      directUploadSchema.safeParse(upload),
    ];
    if (!parsedUpload.success) return { success: false, error: "La imagen de la figurita no es válida." };
    if (!parsedInput.success) {
      await deleteAlbumStickerImage(parsedUpload.data.publicId);
      return { success: false, error: "Revisá los datos de la figurita." };
    }

    const image = buildAlbumStickerImageFromUpload(parsedUpload.data);
    try {
      const sticker = await prisma.albumSticker.create({
        data: {
          ...parsedInput.data,
          title: parsedInput.data.title || null,
          imageUrl: image.imageUrl,
          publicId: image.publicId,
          format: image.format,
          width: image.width,
          height: image.height,
        },
        include: stickerInclude,
      });
      revalidateAlbumRoutes();
      return { success: true, data: serializeSticker(sticker) };
    } catch (error) {
      await deleteAlbumStickerImage(image.publicId);
      throw error;
    }
  } catch (error) {
    return errorResult(error, "No se pudo crear la figurita.");
  }
}

export async function updateAlbumStickerAction(
  stickerId: number,
  input: AlbumStickerInput,
  upload: DirectPlayerMediaUpload | null,
): Promise<ActionResult<AlbumSticker>> {
  try {
    await requireAdminSession();
    const [parsedId, parsedInput, parsedUpload] = [
      stickerIdSchema.safeParse(stickerId),
      stickerInputSchema.safeParse(input),
      upload ? directUploadSchema.safeParse(upload) : null,
    ];
    if (!parsedId.success || !parsedInput.success || (parsedUpload && !parsedUpload.success)) {
      if (parsedUpload?.success) await deleteAlbumStickerImage(parsedUpload.data.publicId);
      return { success: false, error: "Revisá los datos de la figurita." };
    }

    const previous = await prisma.albumSticker.findUnique({ where: { id: parsedId.data } });
    if (!previous) {
      if (parsedUpload?.success) await deleteAlbumStickerImage(parsedUpload.data.publicId);
      return { success: false, error: "La figurita ya no existe." };
    }

    const replacement = parsedUpload?.success
      ? buildAlbumStickerImageFromUpload(parsedUpload.data)
      : null;
    try {
      const sticker = await prisma.albumSticker.update({
        where: { id: parsedId.data },
        data: {
          ...parsedInput.data,
          title: parsedInput.data.title || null,
          ...(replacement ? {
            imageUrl: replacement.imageUrl,
            publicId: replacement.publicId,
            format: replacement.format,
            width: replacement.width,
            height: replacement.height,
          } : {}),
        },
        include: stickerInclude,
      });
      if (replacement) await deleteAlbumStickerImage(previous.publicId);
      revalidateAlbumRoutes();
      return { success: true, data: serializeSticker(sticker) };
    } catch (error) {
      if (replacement) await deleteAlbumStickerImage(replacement.publicId);
      throw error;
    }
  } catch (error) {
    return errorResult(error, "No se pudo actualizar la figurita.");
  }
}

export async function deleteAlbumStickerAction(stickerId: number): Promise<ActionResult<{ id: number }>> {
  try {
    await requireAdminSession();
    const parsedId = stickerIdSchema.safeParse(stickerId);
    if (!parsedId.success) return { success: false, error: "La figurita no es válida." };

    const sticker = await prisma.albumSticker.delete({ where: { id: parsedId.data } });
    try {
      await deleteAlbumStickerImage(sticker.publicId);
    } catch (error) {
      console.error("[album] La figurita se eliminó, pero no se pudo borrar su imagen.", error);
    }
    revalidateAlbumRoutes();
    return { success: true, data: { id: parsedId.data } };
  } catch (error) {
    return errorResult(error, "No se pudo eliminar la figurita.");
  }
}
