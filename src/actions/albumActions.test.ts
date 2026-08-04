import { beforeEach, describe, expect, it, vi } from "vitest";

const albumMocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  revalidatePath: vi.fn(),
  createSignature: vi.fn(),
  buildImage: vi.fn(),
  deleteImage: vi.fn(),
  findMany: vi.fn(),
  create: vi.fn(),
  findUnique: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("@/lib/adminAuth", () => ({ requireAdminSession: albumMocks.requireAdmin }));
vi.mock("next/cache", () => ({ revalidatePath: albumMocks.revalidatePath }));
vi.mock("@/lib/cloudinary", () => ({
  MAX_PLAYER_IMAGE_SIZE: 5 * 1024 * 1024,
  createAlbumStickerUploadSignature: albumMocks.createSignature,
  buildAlbumStickerImageFromUpload: albumMocks.buildImage,
  deleteAlbumStickerImage: albumMocks.deleteImage,
}));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    albumSticker: {
      findMany: albumMocks.findMany,
      create: albumMocks.create,
      findUnique: albumMocks.findUnique,
      update: albumMocks.update,
      delete: albumMocks.delete,
    },
  },
}));

import {
  createAlbumStickerAction,
  getAlbumStickerUploadSignatureAction,
  getAlbumStickersAction,
} from "./albumActions";

const record = {
  id: 4,
  title: "Primera edición",
  edition: "Temporada 2026",
  imageUrl: "https://res.cloudinary.com/test/sticker.webp",
  publicId: "lemare-fc/album/sticker",
  format: "webp",
  width: 1024,
  height: 1536,
  active: true,
  sortOrder: 1,
  playerId: 2,
  player: { id: 2, name: "Santiago Tosini", number: 5, position: "Mediocampista", active: true },
  createdAt: new Date("2026-08-04T00:00:00.000Z"),
  updatedAt: new Date("2026-08-04T00:00:00.000Z"),
};

const upload = {
  publicId: record.publicId,
  format: "webp",
  width: 1024,
  height: 1536,
  bytes: 450_000,
};

describe("acciones del álbum", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    albumMocks.requireAdmin.mockResolvedValue(undefined);
    albumMocks.deleteImage.mockResolvedValue(undefined);
    albumMocks.buildImage.mockReturnValue({
      imageUrl: record.imageUrl,
      publicId: record.publicId,
      format: "webp",
      width: 1024,
      height: 1536,
    });
  });

  it("lista únicamente figuritas públicas de jugadores activos", async () => {
    albumMocks.findMany.mockResolvedValue([record]);

    const result = await getAlbumStickersAction();

    expect(result).toMatchObject({ success: true, data: [{ id: 4, player: { name: "Santiago Tosini" } }] });
    expect(albumMocks.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { active: true, player: { active: true } },
    }));
  });

  it("firma la subida solamente después de validar al administrador", async () => {
    albumMocks.createSignature.mockReturnValue({
      cloudName: "lemare",
      apiKey: "public-key",
      timestamp: 123,
      signature: "signed",
      assetFolder: "lemare-fc/album",
      publicIdPrefix: "lemare-fc/album",
    });

    const result = await getAlbumStickerUploadSignatureAction();

    expect(result).toMatchObject({ success: true, data: { signature: "signed" } });
    expect(albumMocks.requireAdmin).toHaveBeenCalledOnce();
  });

  it("crea y serializa una figurita asignada a un jugador", async () => {
    albumMocks.create.mockResolvedValue(record);

    const result = await createAlbumStickerAction({
      playerId: 2,
      title: "Primera edición",
      edition: "Temporada 2026",
      active: true,
      sortOrder: 1,
    }, upload);

    expect(result).toMatchObject({ success: true, data: { id: 4, playerId: 2 } });
    expect(albumMocks.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ playerId: 2, publicId: record.publicId }),
    }));
    expect(albumMocks.revalidatePath).toHaveBeenCalledWith("/album");
  });

  it("elimina la imagen subida si Prisma no puede guardar la figurita", async () => {
    albumMocks.create.mockRejectedValue(new Error("database unavailable"));

    const result = await createAlbumStickerAction({
      playerId: 2,
      title: null,
      edition: "Temporada 2026",
      active: true,
      sortOrder: 0,
    }, upload);

    expect(result).toEqual({ success: false, error: "No se pudo crear la figurita." });
    expect(albumMocks.deleteImage).toHaveBeenCalledWith(record.publicId);
  });
});
