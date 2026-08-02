"use server";

import { Prisma, SocialMediaType as PrismaSocialMediaType } from "@/generated/prisma/client";
import {
  deletePlayerImages,
  deletePlayerVideo,
  MAX_PLAYER_IMAGES,
  uploadPlayerImages,
  uploadPlayerVideo,
  type UploadedPlayerImage,
  type UploadedPlayerVideo,
} from "@/lib/cloudinary";
import { requireAdminSession } from "@/lib/adminAuth";
import { prisma } from "@/lib/prisma";
import { playerInputSchema } from "@/schemas/actionSchemas";
import type { ActionResult, Player, PlayerStats } from "@/types";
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
      videoUrl: record.presentationVideo.videoUrl,
      posterUrl: record.presentationVideo.posterUrl,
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

function getFiles(formData: FormData): File[] {
  return formData.getAll("images").filter((entry): entry is File => entry instanceof File && entry.size > 0);
}

function getPresentationVideoFile(formData: FormData): File | null {
  const entry = formData.get("presentationVideo");
  return entry instanceof File && entry.size > 0 ? entry : null;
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
  let uploadedImages: UploadedPlayerImage[] = [];
  let uploadedVideo: UploadedPlayerVideo | null = null;
  try {
    await requireAdminSession();
    const parsed = parsePlayerFormData(formData);
    if (!parsed.success) return parsed;
    const uniqueFields = await validateUniquePlayerFields(parsed.data);
    if (!uniqueFields.success) return uniqueFields;

    uploadedImages = await uploadPlayerImages(getFiles(formData));
    uploadedVideo = await uploadPlayerVideo(getPresentationVideoFile(formData));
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
    await deletePlayerImages(uploadedImages.map((image) => image.publicId)).catch(() => undefined);
    await deletePlayerVideo(uploadedVideo?.publicId).catch(() => undefined);
    return errorResult(error);
  }
}

export async function updatePlayerAction(playerId: number, formData: FormData): Promise<ActionResult<Player>> {
  let uploadedImages: UploadedPlayerImage[] = [];
  let uploadedVideo: UploadedPlayerVideo | null = null;
  try {
    await requireAdminSession();
    const parsed = parsePlayerFormData(formData);
    if (!parsed.success) return parsed;
    const uniqueFields = await validateUniquePlayerFields(parsed.data, playerId);
    if (!uniqueFields.success) return uniqueFields;

    const imagesToRemove = parseRemovedImageIds(formData);
    const newFiles = getFiles(formData);
    const newVideoFile = getPresentationVideoFile(formData);
    const removePresentationVideo = formData.get("removePresentationVideo") === "true";
    const removedImages = imagesToRemove.length > 0
      ? await prisma.playerImage.findMany({
          where: { playerId, id: { in: imagesToRemove } },
          select: { publicId: true },
        })
      : [];

    const existingImageCount = await prisma.playerImage.count({ where: { playerId } });
    if (existingImageCount - removedImages.length + newFiles.length > MAX_PLAYER_IMAGES) {
      return { success: false, error: `Solo se permiten ${MAX_PLAYER_IMAGES} imágenes por jugador.` };
    }

    uploadedImages = await uploadPlayerImages(newFiles);
    const previousVideo = newVideoFile || removePresentationVideo
      ? await prisma.playerVideo.findUnique({ where: { playerId }, select: { publicId: true } })
      : null;
    uploadedVideo = await uploadPlayerVideo(newVideoFile);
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
    await deletePlayerImages(uploadedImages.map((image) => image.publicId)).catch(() => undefined);
    await deletePlayerVideo(uploadedVideo?.publicId).catch(() => undefined);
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
