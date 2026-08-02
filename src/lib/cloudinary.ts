import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";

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

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
export const MAX_PLAYER_VIDEO_SIZE = 15 * 1024 * 1024;
export const MAX_PLAYER_IMAGES = 5;
const PLAYER_IMAGE_FOLDER = process.env.CLOUDINARY_IMAGE_FOLDER || "lemare-fc/players";
const PLAYER_VIDEO_FOLDER = process.env.CLOUDINARY_VIDEO_FOLDER || "lemare-fc/players/videos";

function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Falta configurar Cloudinary en las variables de entorno.");
  }

  cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
}

export async function uploadPlayerImages(files: File[]): Promise<UploadedPlayerImage[]> {
  if (files.length === 0) return [];
  if (files.length > MAX_PLAYER_IMAGES) {
    throw new Error(`Solo se permiten ${MAX_PLAYER_IMAGES} imágenes por jugador.`);
  }
  configureCloudinary();

  const results = await Promise.allSettled(files.map(async (file) => {
    if (!file.type.startsWith("image/")) {
      throw new Error(`El archivo ${file.name} no es una imagen válida.`);
    }
    if (file.size > MAX_IMAGE_SIZE) {
      throw new Error(`La imagen ${file.name} supera el límite de 5 MB.`);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;
    const result: UploadApiResponse = await cloudinary.uploader.upload(dataUri, {
      asset_folder: PLAYER_IMAGE_FOLDER,
      public_id_prefix: PLAYER_IMAGE_FOLDER,
      resource_type: "image",
    });

    return {
      imageUrl: result.secure_url,
      publicId: result.public_id,
      format: result.format,
      width: result.width,
      height: result.height,
    };
  }));
  const uploaded = results.flatMap((result) => result.status === "fulfilled" ? [result.value] : []);
  const failed = results.find((result) => result.status === "rejected");

  if (failed?.status === "rejected") {
    await deletePlayerImages(uploaded.map((image) => image.publicId)).catch(() => undefined);
    throw failed.reason instanceof Error ? failed.reason : new Error("No se pudieron subir todas las imágenes.");
  }

  return uploaded;
}

export async function deletePlayerImages(publicIds: string[]): Promise<void> {
  if (publicIds.length === 0) return;
  configureCloudinary();
  await Promise.all(publicIds.map((publicId) => cloudinary.uploader.destroy(publicId)));
}

export async function uploadPlayerVideo(file: File | null): Promise<UploadedPlayerVideo | null> {
  if (!file) return null;
  if (!file.type.startsWith("video/")) {
    throw new Error(`El archivo ${file.name} no es un video válido.`);
  }
  if (file.size > MAX_PLAYER_VIDEO_SIZE) {
    throw new Error(`El video ${file.name} supera el límite de 15 MB.`);
  }

  configureCloudinary();
  const buffer = Buffer.from(await file.arrayBuffer());
  const dataUri = `data:${file.type};base64,${buffer.toString("base64")}`;
  const result: UploadApiResponse = await cloudinary.uploader.upload(dataUri, {
    asset_folder: PLAYER_VIDEO_FOLDER,
    public_id_prefix: PLAYER_VIDEO_FOLDER,
    resource_type: "video",
  });
  const endOffset = Math.max((result.duration ?? 0) - 0.05, 0);
  const videoUrl = cloudinary.url(result.public_id, {
    secure: true,
    resource_type: "video",
    format: "mp4",
    transformation: [
      { gravity: "auto" },
      {
        width: 720,
        height: 1080,
        crop: "fill",
        quality: "auto",
        video_codec: "h264",
      },
    ],
  });
  const posterUrl = cloudinary.url(result.public_id, {
    secure: true,
    resource_type: "video",
    format: "jpg",
    transformation: [
      { gravity: "auto" },
      {
        start_offset: endOffset,
        width: 720,
        height: 1080,
        crop: "fill",
        quality: "auto",
      },
    ],
  });

  return {
    videoUrl,
    posterUrl,
    publicId: result.public_id,
    format: result.format,
    width: result.width,
    height: result.height,
    duration: result.duration,
  };
}

export async function deletePlayerVideo(publicId: string | null | undefined): Promise<void> {
  if (!publicId) return;
  configureCloudinary();
  await cloudinary.uploader.destroy(publicId, { resource_type: "video" });
}
