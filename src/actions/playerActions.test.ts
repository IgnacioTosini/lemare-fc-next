import { beforeEach, describe, expect, it, vi } from "vitest";
import { Position } from "@/types/positions";

const playerMocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  revalidatePath: vi.fn(),
  findFirst: vi.fn(),
  create: vi.fn(),
  buildImage: vi.fn(),
  buildVideo: vi.fn(),
  getVideoDelivery: vi.fn(),
  deleteImages: vi.fn(),
  deleteVideo: vi.fn(),
}));

vi.mock("@/lib/adminAuth", () => ({ requireAdminSession: playerMocks.requireAdmin }));
vi.mock("next/cache", () => ({ revalidatePath: playerMocks.revalidatePath }));
vi.mock("@/lib/cloudinary", () => ({
  MAX_PLAYER_IMAGE_SIZE: 5 * 1024 * 1024,
  MAX_PLAYER_IMAGES: 5,
  MAX_PLAYER_VIDEO_SIZE: 15 * 1024 * 1024,
  buildPlayerImageFromUpload: playerMocks.buildImage,
  buildPlayerVideoFromUpload: playerMocks.buildVideo,
  getPlayerVideoDeliveryUrls: playerMocks.getVideoDelivery,
  deletePlayerImages: playerMocks.deleteImages,
  deletePlayerVideo: playerMocks.deleteVideo,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    player: { findFirst: playerMocks.findFirst, create: playerMocks.create },
    playerMatchStat: { groupBy: vi.fn() },
    playerImage: { findMany: vi.fn(), count: vi.fn() },
    playerVideo: { findUnique: vi.fn() },
  },
}));

import { createPlayerAction } from "./playerActions";

function validFormData() {
  const data = new FormData();
  data.set("player", JSON.stringify({
    name: "Jugador de Prueba",
    number: 42,
    birthDate: "2000-01-01",
    country: "Argentina",
    height: 1.82,
    position: Position.DEFENSOR,
    description: null,
    active: true,
    socialMedia: [],
  }));
  return data;
}

const record = {
  id: 42,
  name: "Jugador de Prueba",
  number: 42,
  birthDate: new Date("2000-01-01T00:00:00.000Z"),
  country: "Argentina",
  height: 1.82,
  position: Position.DEFENSOR,
  description: null,
  active: true,
  images: [],
  presentationVideo: null,
  socialMedia: [],
  matchStats: [],
  createdAt: new Date("2026-08-01T00:00:00.000Z"),
  updatedAt: new Date("2026-08-01T00:00:00.000Z"),
};

describe("acciones de jugadores", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    playerMocks.requireAdmin.mockResolvedValue(undefined);
    playerMocks.findFirst.mockResolvedValue(null);
    playerMocks.buildImage.mockImplementation((upload) => upload);
    playerMocks.buildVideo.mockImplementation((upload) => upload);
    playerMocks.getVideoDelivery.mockReturnValue({ videoUrl: "video.mp4", posterUrl: "poster.jpg" });
    playerMocks.deleteImages.mockResolvedValue(undefined);
    playerMocks.deleteVideo.mockResolvedValue(undefined);
  });

  it("rechaza datos inválidos antes de consultar duplicados o subir archivos", async () => {
    const data = new FormData();
    data.set("player", JSON.stringify({ name: "A" }));

    expect(await createPlayerAction(data)).toMatchObject({ success: false, error: "Revisa los datos del jugador." });
    expect(playerMocks.findFirst).not.toHaveBeenCalled();
    expect(playerMocks.buildImage).not.toHaveBeenCalled();
  });

  it("rechaza un dorsal duplicado antes de subir archivos", async () => {
    playerMocks.findFirst.mockResolvedValue({ name: "Otra persona", number: 42 });

    expect(await createPlayerAction(validFormData())).toMatchObject({
      success: false,
      fieldErrors: { number: ["El dorsal ya está en uso."] },
    });
    expect(playerMocks.buildImage).not.toHaveBeenCalled();
  });

  it("crea y serializa un jugador autorizado", async () => {
    playerMocks.create.mockResolvedValue(record);
    const result = await createPlayerAction(validFormData());

    expect(result).toMatchObject({
      success: true,
      data: { id: 42, name: "Jugador de Prueba", number: 42, stats: { goals: 0, matchesPlayed: 0 } },
    });
    expect(playerMocks.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ name: "Jugador de Prueba", number: 42, birthDate: new Date("2000-01-01T00:00:00.000Z") }),
    }));
    expect(playerMocks.revalidatePath).toHaveBeenCalledWith("/plantel");
  });

  it("elimina de Cloudinary los archivos subidos si falla Prisma", async () => {
    const uploaded = { imageUrl: "https://res.cloudinary.com/test/image.jpg", publicId: "test/image", format: "jpg" };
    const data = validFormData();
    data.set("uploadedImages", JSON.stringify([{ publicId: "test/image", format: "jpg", bytes: 1024 }]));
    playerMocks.buildImage.mockReturnValue(uploaded);
    playerMocks.create.mockRejectedValue(new Error("database unavailable"));

    const result = await createPlayerAction(data);

    expect(result).toEqual({ success: false, error: "database unavailable" });
    expect(playerMocks.deleteImages).toHaveBeenCalledWith(["test/image"]);
    expect(playerMocks.deleteVideo).toHaveBeenCalledWith(undefined);
  });
});
