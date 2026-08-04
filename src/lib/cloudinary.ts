import { v2 as cloudinary } from "cloudinary";
import type {
  DirectPlayerMediaUpload,
  PlayerMediaResourceType,
  PlayerMediaUploadSignature,
} from "@/types/playerMediaUpload";

export type UploadedPlayerImage = {
  imageUrl: string;
  publicId: string;
  format?: string;
  width?: number;
  height?: number;
};

export type UploadedPlayerVideo = {
  videoUrl: string;
  posterUrl: string;
  publicId: string;
  format?: string;
  width?: number;
  height?: number;
  duration?: number;
};

export const MAX_PLAYER_IMAGE_SIZE = 5 * 1024 * 1024;
export const MAX_PLAYER_VIDEO_SIZE = 15 * 1024 * 1024;
export const MAX_PLAYER_IMAGES = 5;
const PLAYER_IMAGE_FOLDER = process.env.CLOUDINARY_IMAGE_FOLDER || "lemare-fc/players";
const PLAYER_VIDEO_FOLDER = process.env.CLOUDINARY_VIDEO_FOLDER || "lemare-fc/players/videos";
const ALBUM_STICKER_FOLDER = process.env.CLOUDINARY_ALBUM_FOLDER || "lemare-fc/album";
const PLAYER_VIDEO_UPLOAD_TRANSFORMATION = "ac_none,c_limit,h_1920,q_auto:best,vc_h264,w_1080";

function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Falta configurar Cloudinary en las variables de entorno.");
  }

  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
  return { cloudName, apiKey, apiSecret };
}

function folderFor(resourceType: PlayerMediaResourceType) {
  return resourceType === "video" ? PLAYER_VIDEO_FOLDER : PLAYER_IMAGE_FOLDER;
}

function assertPlayerPublicId(publicId: string, resourceType: PlayerMediaResourceType) {
  const folder = folderFor(resourceType);
  if (!publicId.startsWith(`${folder}/`)) {
    throw new Error("El archivo subido no pertenece a la carpeta del plantel.");
  }
}

export function createPlayerUploadSignature(
  resourceType: PlayerMediaResourceType,
): PlayerMediaUploadSignature {
  const { cloudName, apiKey, apiSecret } = configureCloudinary();
  const timestamp = Math.floor(Date.now() / 1000);
  const assetFolder = folderFor(resourceType);
  const publicIdPrefix = assetFolder;
  const videoOptions = resourceType === "video"
    ? { format: "mp4", transformation: PLAYER_VIDEO_UPLOAD_TRANSFORMATION }
    : {};
  const signature = cloudinary.utils.api_sign_request({
    asset_folder: assetFolder,
    public_id_prefix: publicIdPrefix,
    timestamp,
    ...videoOptions,
  }, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    assetFolder,
    publicIdPrefix,
    transformation: videoOptions.transformation,
    targetFormat: videoOptions.format,
  };
}

export function createAlbumStickerUploadSignature(): PlayerMediaUploadSignature {
  const { cloudName, apiKey, apiSecret } = configureCloudinary();
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = cloudinary.utils.api_sign_request({
    asset_folder: ALBUM_STICKER_FOLDER,
    public_id_prefix: ALBUM_STICKER_FOLDER,
    timestamp,
  }, apiSecret);

  return {
    cloudName,
    apiKey,
    timestamp,
    signature,
    assetFolder: ALBUM_STICKER_FOLDER,
    publicIdPrefix: ALBUM_STICKER_FOLDER,
  };
}

function assertAlbumStickerPublicId(publicId: string) {
  if (!publicId.startsWith(`${ALBUM_STICKER_FOLDER}/`)) {
    throw new Error("La imagen subida no pertenece a la carpeta del álbum.");
  }
}

export function buildAlbumStickerImageFromUpload(asset: DirectPlayerMediaUpload): UploadedPlayerImage {
  assertAlbumStickerPublicId(asset.publicId);
  configureCloudinary();
  return {
    imageUrl: cloudinary.url(asset.publicId, {
      secure: true,
      resource_type: "image",
      format: asset.format,
    }),
    publicId: asset.publicId,
    format: asset.format,
    width: asset.width,
    height: asset.height,
  };
}

export async function deleteAlbumStickerImage(publicId: string | null | undefined): Promise<void> {
  if (!publicId) return;
  assertAlbumStickerPublicId(publicId);
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId);
}

export function buildPlayerImageFromUpload(asset: DirectPlayerMediaUpload): UploadedPlayerImage {
  assertPlayerPublicId(asset.publicId, "image");
  configureCloudinary();
  return {
    imageUrl: cloudinary.url(asset.publicId, {
      secure: true,
      resource_type: "image",
      format: asset.format,
    }),
    publicId: asset.publicId,
    format: asset.format,
    width: asset.width,
    height: asset.height,
  };
}

export async function deletePlayerImages(publicIds: string[]): Promise<void> {
  if (publicIds.length === 0) return;
  publicIds.forEach((publicId) => assertPlayerPublicId(publicId, "image"));
  configureCloudinary();
  await Promise.all(publicIds.map((publicId) => cloudinary.uploader.destroy(publicId)));
}

export function buildPlayerVideoFromUpload(asset: DirectPlayerMediaUpload): UploadedPlayerVideo {
  const delivery = getPlayerVideoDeliveryUrls(
    asset.publicId,
    asset.duration,
    asset.width,
    asset.height,
  );

  return {
    ...delivery,
    publicId: asset.publicId,
    format: asset.format,
    width: asset.width,
    height: asset.height,
    duration: asset.duration,
  };
}

export function getPlayerVideoDeliveryUrls(
  publicId: string,
  duration?: number | null,
  sourceWidth?: number | null,
  sourceHeight?: number | null,
) {
  assertPlayerPublicId(publicId, "video");
  configureCloudinary();
  const endOffset = Math.max((duration ?? 0) - 0.05, 0);
  const needsPortraitZoom = Boolean(sourceWidth && sourceHeight && sourceWidth > sourceHeight);
  const portraitSourceCrop = needsPortraitZoom && sourceHeight
    ? [{
        crop: "crop",
        gravity: "center",
        width: Math.round(sourceHeight * 9 / 16),
        height: sourceHeight,
      }]
    : [];
  const videoUrl = cloudinary.url(publicId, {
    secure: true,
    resource_type: "video",
    format: "mp4",
    transformation: [
      ...portraitSourceCrop,
      { gravity: "auto" },
      {
        width: 1080,
        height: 1350,
        crop: "fill",
        quality: "auto:best",
        video_codec: "h264",
      },
    ],
  });
  const posterUrl = cloudinary.url(publicId, {
    secure: true,
    resource_type: "video",
    format: "jpg",
    transformation: [
      ...portraitSourceCrop,
      { gravity: "auto" },
      {
        start_offset: endOffset,
        width: 1080,
        height: 1350,
        crop: "fill",
        quality: "auto:best",
      },
    ],
  });

  return { videoUrl, posterUrl };
}

export async function deletePlayerVideo(publicId: string | null | undefined): Promise<void> {
  if (!publicId) return;
  assertPlayerPublicId(publicId, "video");
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId, { resource_type: "video" });
}
