"use server";

import { Prisma, SocialMediaType as PrismaSocialMediaType } from "@prisma/client";
import {
  buildPlayerImageFromUpload,
  buildPlayerVideoFromUpload,
  deletePlayerImages,
  deletePlayerVideo,
  getPlayerVideoDeliveryUrls,
  MAX_PLAYER_IMAGE_SIZE,
  MAX_PLAYER_IMAGES,
  MAX_PLAYER_VIDEO_SIZE,
  type UploadedPlayerImage,
  type UploadedPlayerVideo,
} from "@/lib/cloudinary";
import { requireAdminSession } from "@/lib/adminAuth";
import { prisma } from "@/lib/prisma";
import { playerInputSchema } from "@/schemas/actionSchemas";
import type { ActionResult, Player, PlayerStats } from "@/types";
import type { DirectPlayerMediaUpload } from "@/types/playerMediaUpload";
import { Position } from "@/types/positions";
import { SocialMediaType } from "@/types/socialMedia";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const playerInclude = {
  images: true,
  presentationVideo: true,
  socialMedia: true,
  matchStats: true,
} satisfies Prisma.PlayerInclude;

const playerListInclude = {
  images: true,
  presentationVideo: true,
  socialMedia: true,
} satisfies Prisma.PlayerInclude;

type PlayerRecord = Prisma.PlayerGetPayload<{ include: typeof playerInclude }>;
type PlayerListRecord = Prisma.PlayerGetPayload<{ include: typeof playerListInclude }>;
type PlayerInputData = z.infer<typeof playerInputSchema>;

const directUploadSchema = z.object({
  publicId: z.string().trim().min(1).max(500),
  format: z.string().trim().min(1).max(20).optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  duration: z.number().nonnegative().optional(),
  bytes: z.number().int().nonnegative(),
});

const socialToPrisma: Record<SocialMediaType, PrismaSocialMediaType> = {
  [SocialMediaType.INSTAGRAM]: PrismaSocialMediaType.INSTAGRAM,
  [SocialMediaType.FACEBOOK]: PrismaSocialMediaType.FACEBOOK,
  [SocialMediaType.TWITTER]: PrismaSocialMediaType.TWITTER,
  [SocialMediaType.YOUTUBE]: PrismaSocialMediaType.YOUTUBE,
  [SocialMediaType.TIKTOK]: PrismaSocialMediaType.TIKTOK,
  [SocialMediaType.LINKEDIN]: PrismaSocialMediaType.LINKEDIN,
};

const prismaToSocial: Record<PrismaSocialMediaType, SocialMediaType> = {
  [PrismaSocialMediaType.INSTAGRAM]: SocialMediaType.INSTAGRAM,
  [PrismaSocialMediaType.FACEBOOK]: SocialMediaType.FACEBOOK,
  [PrismaSocialMediaType.TWITTER]: SocialMediaType.TWITTER,
  [PrismaSocialMediaType.YOUTUBE]: SocialMediaType.YOUTUBE,
  [PrismaSocialMediaType.TIKTOK]: SocialMediaType.TIKTOK,
  [PrismaSocialMediaType.LINKEDIN]: SocialMediaType.LINKEDIN,
};

function calculateAge(birthDate: Date | null): number | null {
  if (!birthDate) return null;
  const today = new Date();
  let age = today.getUTCFullYear() - birthDate.getUTCFullYear();
  const monthDifference = today.getUTCMonth() - birthDate.getUTCMonth();
  if (monthDifference < 0 || (monthDifference === 0 && today.getUTCDate() < birthDate.getUTCDate())) {
    age -= 1;
  }
  return age;
}

function aggregateStats(record: PlayerRecord): PlayerStats {
  return record.matchStats.reduce<PlayerStats>((total, stat) => ({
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
}

function serializePlayer(record: PlayerListRecord, stats: PlayerStats): Player {
  const videoDelivery = record.presentationVideo
    ? getPlayerVideoDeliveryUrls(
        record.presentationVideo.publicId,
        record.presentationVideo.duration,
        record.presentationVideo.width,
        record.presentationVideo.height,
      )
    : null;

  return {
    id: record.id,
    name: record.name,
    number: record.number,
    birthDate: record.birthDate?.toISOString().slice(0, 10) ?? null,
    age: calculateAge(record.birthDate),
    country: record.country,
    height: record.height,
    position: record.position as Position | null,
    description: record.description,
    active: record.active,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    images: record.images.map((image) => ({
      id: image.id,
      url: image.imageUrl,
      publicId: image.publicId,
      format: image.format ?? undefined,
      width: image.width ?? undefined,
      height: image.height ?? undefined,
    })),
    presentationVideo: record.presentationVideo ? {
      id: record.presentationVideo.id,
      videoUrl: videoDelivery?.videoUrl ?? record.presentationVideo.videoUrl,
      posterUrl: videoDelivery?.posterUrl ?? record.presentationVideo.posterUrl,
      publicId: record.presentationVideo.publicId,
      format: record.presentationVideo.format ?? undefined,
      width: record.presentationVideo.width ?? undefined,
      height: record.presentationVideo.height ?? undefined,
      duration: record.presentationVideo.duration ?? undefined,
    } : null,
    socialMedia: record.socialMedia.map((social) => ({
      id: social.id,
      typeOfSocialMedia: prismaToSocial[social.typeOfSocialMedia],
      url: social.url,
    })),
    stats,
  };
}

function serializeDetailedPlayer(record: PlayerRecord): Player {
  return serializePlayer(record, aggregateStats(record));
}

function parseBirthDate(value: string | null | undefined): Date | null {
  return value ? new Date(`${value}T00:00:00.000Z`) : null;
}

function imageCreateData(images: UploadedPlayerImage[]) {
  return images.map((image) => ({
    imageUrl: image.imageUrl,
    publicId: image.publicId,
    format: image.format,
    width: image.width,
    height: image.height,
  }));
}

function videoCreateData(video: UploadedPlayerVideo) {
  return {
    videoUrl: video.videoUrl,
    posterUrl: video.posterUrl,
    publicId: video.publicId,
    format: video.format,
    width: video.width,
    height: video.height,
    duration: video.duration,
  };
}

function socialCreateData(input: PlayerInputData) {
  return input.socialMedia.map((social) => ({
    typeOfSocialMedia: socialToPrisma[social.typeOfSocialMedia],
    url: social.url,
  }));
}

function parseUploadJson(value: FormDataEntryValue | null): unknown {
  if (typeof value !== "string" || !value) return null;
  try {
    return JSON.parse(value);
  } catch {
    throw new Error("Los datos de los archivos subidos no son válidos.");
  }
}

function getUploadedImagePayloads(formData: FormData): DirectPlayerMediaUpload[] {
  const value = parseUploadJson(formData.get("uploadedImages"));
  if (value === null) return [];
  const parsed = z.array(directUploadSchema.extend({
    bytes: z.number().int().nonnegative().max(MAX_PLAYER_IMAGE_SIZE),
  })).max(MAX_PLAYER_IMAGES).safeParse(value);
  if (!parsed.success) throw new Error("Las imágenes subidas no son válidas o superan el límite permitido.");
  return parsed.data;
}

function getUploadedVideoPayload(formData: FormData): DirectPlayerMediaUpload | null {
  const value = parseUploadJson(formData.get("uploadedVideo"));
  if (value === null) return null;
  const parsed = directUploadSchema.extend({
    bytes: z.number().int().nonnegative().max(MAX_PLAYER_VIDEO_SIZE),
  }).safeParse(value);
  if (!parsed.success) throw new Error("El video subido no es válido o supera el límite permitido.");
  return parsed.data;
}

function parseRemovedImageIds(formData: FormData): number[] {
  const value = formData.get("imagesToRemove");
  if (typeof value !== "string" || !value) return [];
  const parsed = z.array(z.number().int().positive()).safeParse(JSON.parse(value));
  return parsed.success ? [...new Set(parsed.data)] : [];
}

function parsePlayerFormData(formData: FormData): ActionResult<PlayerInputData> {
  const rawPlayer = formData.get("player");
  if (typeof rawPlayer !== "string") {
    return { success: false, error: "No se recibieron los datos del jugador." };
  }

  try {
    const parsed = playerInputSchema.safeParse(JSON.parse(rawPlayer));
    if (!parsed.success) {
      return {
        success: false,
        error: "Revisa los datos del jugador.",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
      };
    }
    return { success: true, data: parsed.data };
  } catch {
    return { success: false, error: "Los datos del jugador no tienen un formato válido." };
  }
}

async function validateUniquePlayerFields(input: PlayerInputData, currentPlayerId?: number): Promise<ActionResult<true>> {
  const duplicate = await prisma.player.findFirst({
    where: {
      id: currentPlayerId ? { not: currentPlayerId } : undefined,
      OR: [
        { name: { equals: input.name, mode: "insensitive" } },
        { number: input.number },
      ],
    },
    select: { name: true, number: true },
  });

  if (!duplicate) return { success: true, data: true };
  if (duplicate.name.localeCompare(input.name, "es", { sensitivity: "base" }) === 0) {
    return { success: false, error: "Ya existe un integrante con ese nombre.", fieldErrors: { name: ["El nombre ya está en uso."] } };
  }
  return { success: false, error: "Ese dorsal ya está asignado a otro integrante.", fieldErrors: { number: ["El dorsal ya está en uso."] } };
}

function errorResult<T>(error: unknown): ActionResult<T> {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return { success: false, error: "Ya existe un jugador con esos datos únicos." };
  }
  return {
    success: false,
    error: error instanceof Error ? error.message : "Ocurrió un error inesperado.",
  };
}

function revalidatePlayerRoutes() {
  revalidatePath("/");
  revalidatePath("/plantel");
  revalidatePath("/quienes-somos");
  revalidatePath("/admin");
}

async function discardUploadedMedia(
  images: UploadedPlayerImage[],
  video: UploadedPlayerVideo | null,
) {
  await deletePlayerImages(images.map((image) => image.publicId)).catch(() => undefined);
  await deletePlayerVideo(video?.publicId).catch(() => undefined);
}

export async function getPlayersAction(): Promise<ActionResult<Player[]>> {
  try {
    const [players, totals, playedCounts] = await Promise.all([
      prisma.player.findMany({
        include: playerListInclude,
        orderBy: [{ active: "desc" }, { name: "asc" }],
      }),
      prisma.playerMatchStat.groupBy({
        by: ["playerId"],
        _sum: {
          goals: true,
          assists: true,
          yellowCards: true,
          redCards: true,
          minutesPlayed: true,
        },
      }),
      prisma.playerMatchStat.groupBy({
        by: ["playerId"],
        where: { played: true },
        _count: { _all: true },
      }),
    ]);
    const totalsByPlayer = new Map(totals.map((total) => [total.playerId, total._sum]));
    const playedByPlayer = new Map(playedCounts.map((total) => [total.playerId, total._count._all]));

    return {
      success: true,
      data: players.map((player) => {
        const total = totalsByPlayer.get(player.id);
        return serializePlayer(player, {
          goals: total?.goals ?? 0,
          assists: total?.assists ?? 0,
          matchesPlayed: playedByPlayer.get(player.id) ?? 0,
          yellowCards: total?.yellowCards ?? 0,
          redCards: total?.redCards ?? 0,
          minutesPlayed: total?.minutesPlayed ?? 0,
        });
      }),
    };
  } catch (error) {
    return errorResult(error);
  }
}

export async function getPlayerAction(playerId: number): Promise<ActionResult<Player | null>> {
  try {
    const player = await prisma.player.findUnique({
      where: { id: playerId },
      include: playerInclude,
    });
    return { success: true, data: player ? serializeDetailedPlayer(player) : null };
  } catch (error) {
    return errorResult(error);
  }
}

export async function createPlayerAction(formData: FormData): Promise<ActionResult<Player>> {
  const uploadedImages: UploadedPlayerImage[] = [];
  let uploadedVideo: UploadedPlayerVideo | null = null;
  try {
    await requireAdminSession();
    for (const upload of getUploadedImagePayloads(formData)) {
      uploadedImages.push(buildPlayerImageFromUpload(upload));
    }
    const uploadedVideoPayload = getUploadedVideoPayload(formData);
    uploadedVideo = uploadedVideoPayload ? buildPlayerVideoFromUpload(uploadedVideoPayload) : null;

    const parsed = parsePlayerFormData(formData);
    if (!parsed.success) {
      await discardUploadedMedia(uploadedImages, uploadedVideo);
      return parsed;
    }
    const uniqueFields = await validateUniquePlayerFields(parsed.data);
    if (!uniqueFields.success) {
      await discardUploadedMedia(uploadedImages, uploadedVideo);
      return uniqueFields;
    }
    const input = parsed.data;
    const player = await prisma.player.create({
      data: {
        name: input.name,
        number: input.number ?? null,
        birthDate: parseBirthDate(input.birthDate),
        country: input.country ?? null,
        height: input.height ?? null,
        position: input.position ?? null,
        description: input.description ?? null,
        active: input.active ?? true,
        images: { create: imageCreateData(uploadedImages) },
        presentationVideo: uploadedVideo ? { create: videoCreateData(uploadedVideo) } : undefined,
        socialMedia: { create: socialCreateData(input) },
      },
      include: playerInclude,
    });

    revalidatePlayerRoutes();
    return { success: true, data: serializeDetailedPlayer(player) };
  } catch (error) {
    await discardUploadedMedia(uploadedImages, uploadedVideo);
    return errorResult(error);
  }
}

export async function updatePlayerAction(playerId: number, formData: FormData): Promise<ActionResult<Player>> {
  const uploadedImages: UploadedPlayerImage[] = [];
  let uploadedVideo: UploadedPlayerVideo | null = null;
  try {
    await requireAdminSession();
    for (const upload of getUploadedImagePayloads(formData)) {
      uploadedImages.push(buildPlayerImageFromUpload(upload));
    }
    const uploadedVideoPayload = getUploadedVideoPayload(formData);
    uploadedVideo = uploadedVideoPayload ? buildPlayerVideoFromUpload(uploadedVideoPayload) : null;

    const parsed = parsePlayerFormData(formData);
    if (!parsed.success) {
      await discardUploadedMedia(uploadedImages, uploadedVideo);
      return parsed;
    }
    const uniqueFields = await validateUniquePlayerFields(parsed.data, playerId);
    if (!uniqueFields.success) {
      await discardUploadedMedia(uploadedImages, uploadedVideo);
      return uniqueFields;
    }

    const imagesToRemove = parseRemovedImageIds(formData);
    const removePresentationVideo = formData.get("removePresentationVideo") === "true";
    const removedImages = imagesToRemove.length > 0
      ? await prisma.playerImage.findMany({
          where: { playerId, id: { in: imagesToRemove } },
          select: { publicId: true },
        })
      : [];

    const existingImageCount = await prisma.playerImage.count({ where: { playerId } });
    if (existingImageCount - removedImages.length + uploadedImages.length > MAX_PLAYER_IMAGES) {
      await discardUploadedMedia(uploadedImages, uploadedVideo);
      return { success: false, error: `Solo se permiten ${MAX_PLAYER_IMAGES} imágenes por jugador.` };
    }

    const previousVideo = uploadedVideo || removePresentationVideo
      ? await prisma.playerVideo.findUnique({ where: { playerId }, select: { publicId: true } })
      : null;
    const input = parsed.data;
    const player = await prisma.player.update({
      where: { id: playerId },
      data: {
        name: input.name,
        number: input.number ?? null,
        birthDate: parseBirthDate(input.birthDate),
        country: input.country ?? null,
        height: input.height ?? null,
        position: input.position ?? null,
        description: input.description ?? null,
        active: input.active,
        images: {
          deleteMany: imagesToRemove.length > 0 ? { id: { in: imagesToRemove } } : undefined,
          create: imageCreateData(uploadedImages),
        },
        presentationVideo: uploadedVideo
          ? {
              upsert: {
                create: videoCreateData(uploadedVideo),
                update: videoCreateData(uploadedVideo),
              },
            }
          : removePresentationVideo && previousVideo
            ? { delete: true }
            : undefined,
        socialMedia: {
          deleteMany: {},
          create: socialCreateData(input),
        },
      },
      include: playerInclude,
    });

    await deletePlayerImages(removedImages.map((image) => image.publicId)).catch(console.error);
    if (previousVideo && (uploadedVideo || removePresentationVideo)) {
      await deletePlayerVideo(previousVideo.publicId).catch(console.error);
    }
    revalidatePlayerRoutes();
    return { success: true, data: serializeDetailedPlayer(player) };
  } catch (error) {
    await discardUploadedMedia(uploadedImages, uploadedVideo);
    return errorResult(error);
  }
}

export async function setPlayerActiveAction(playerId: number, active: boolean): Promise<ActionResult<Player>> {
  try {
    await requireAdminSession();
    const player = await prisma.player.update({
      where: { id: playerId },
      data: { active },
      include: playerInclude,
    });
    revalidatePlayerRoutes();
    return { success: true, data: serializeDetailedPlayer(player) };
  } catch (error) {
    return errorResult(error);
  }
}

export async function deletePlayerAction(playerId: number): Promise<ActionResult<{ id: number }>> {
  try {
    await requireAdminSession();
    const player = await prisma.player.findUnique({
      where: { id: playerId },
      select: {
        images: { select: { publicId: true } },
        presentationVideo: { select: { publicId: true } },
      },
    });
    if (!player) return { success: false, error: "El jugador no existe." };

    await prisma.player.delete({ where: { id: playerId } });
    await deletePlayerImages(player.images.map((image) => image.publicId)).catch(console.error);
    await deletePlayerVideo(player.presentationVideo?.publicId).catch(console.error);
    revalidatePlayerRoutes();
    return { success: true, data: { id: playerId } };
  } catch (error) {
    return errorResult(error);
  }
}
