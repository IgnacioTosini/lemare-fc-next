import { beforeEach, describe, expect, it, vi } from "vitest";

const mediaMocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  createSignature: vi.fn(),
  deleteImages: vi.fn(),
  deleteVideo: vi.fn(),
}));

vi.mock("@/lib/adminAuth", () => ({ requireAdminSession: mediaMocks.requireAdmin }));
vi.mock("@/lib/cloudinary", () => ({
  createPlayerUploadSignature: mediaMocks.createSignature,
  deletePlayerImages: mediaMocks.deleteImages,
  deletePlayerVideo: mediaMocks.deleteVideo,
}));

import {
  discardPlayerMediaUploadsAction,
  getPlayerMediaUploadSignatureAction,
} from "./playerMediaActions";

describe("acciones de medios del plantel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mediaMocks.requireAdmin.mockResolvedValue(undefined);
    mediaMocks.deleteImages.mockResolvedValue(undefined);
    mediaMocks.deleteVideo.mockResolvedValue(undefined);
    mediaMocks.createSignature.mockReturnValue({
      cloudName: "lemare",
      apiKey: "public-key",
      timestamp: 123,
      signature: "signed-value",
      assetFolder: "lemare-fc/players",
      publicIdPrefix: "lemare-fc/players",
    });
  });

  it("entrega una firma de subida a un administrador autenticado", async () => {
    const result = await getPlayerMediaUploadSignatureAction("image");

    expect(result).toMatchObject({ success: true, data: { apiKey: "public-key", signature: "signed-value" } });
    expect(mediaMocks.requireAdmin).toHaveBeenCalledOnce();
    expect(mediaMocks.createSignature).toHaveBeenCalledWith("image");
  });

  it("descarta imágenes y video previamente subidos", async () => {
    const image = { publicId: "lemare-fc/players/image", format: "jpg", bytes: 1024 };
    const video = { publicId: "lemare-fc/players/videos/video", format: "mp4", bytes: 2048 };

    expect(await discardPlayerMediaUploadsAction({ images: [image], video })).toEqual({ success: true, data: true });
    expect(mediaMocks.deleteImages).toHaveBeenCalledWith([image.publicId]);
    expect(mediaMocks.deleteVideo).toHaveBeenCalledWith(video.publicId);
  });

  it("no firma subidas cuando la sesión no es válida", async () => {
    mediaMocks.requireAdmin.mockRejectedValue(new Error("No autorizado"));

    expect(await getPlayerMediaUploadSignatureAction("video")).toEqual({ success: false, error: "No autorizado" });
    expect(mediaMocks.createSignature).not.toHaveBeenCalled();
  });
});
