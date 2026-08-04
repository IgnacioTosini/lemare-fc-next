import { getPlayerMediaUploadSignatureAction } from "@/actions/playerMediaActions";
import { getAlbumStickerUploadSignatureAction } from "@/actions/albumActions";
import type {
  DirectPlayerMediaUpload,
  PlayerMediaResourceType,
} from "@/types/playerMediaUpload";
import { optimizePlayerImage } from "@/lib/optimizePlayerImage";

type CloudinaryUploadResponse = {
  public_id?: string;
  format?: string;
  width?: number;
  height?: number;
  duration?: number;
  bytes?: number;
  error?: { message?: string };
};

export async function uploadPlayerMediaFile(
  file: File,
  resourceType: PlayerMediaResourceType,
): Promise<DirectPlayerMediaUpload> {
  const preparedFile = resourceType === "image" ? await optimizePlayerImage(file) : file;
  const signed = await getPlayerMediaUploadSignatureAction(resourceType);
  if (!signed.success) throw new Error(signed.error);

  const uploadData = new FormData();
  uploadData.set("file", preparedFile);
  uploadData.set("api_key", signed.data.apiKey);
  uploadData.set("timestamp", String(signed.data.timestamp));
  uploadData.set("signature", signed.data.signature);
  uploadData.set("asset_folder", signed.data.assetFolder);
  uploadData.set("public_id_prefix", signed.data.publicIdPrefix);
  if (signed.data.transformation) uploadData.set("transformation", signed.data.transformation);
  if (signed.data.targetFormat) uploadData.set("format", signed.data.targetFormat);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.data.cloudName)}/${resourceType}/upload`,
    { method: "POST", body: uploadData },
  );
  const result = await response.json() as CloudinaryUploadResponse;

  if (!response.ok || !result.public_id || typeof result.bytes !== "number") {
    throw new Error(result.error?.message || `No se pudo subir ${file.name}.`);
  }

  return {
    publicId: result.public_id,
    format: result.format,
    width: result.width,
    height: result.height,
    duration: result.duration,
    bytes: result.bytes,
  };
}

export async function uploadAlbumStickerFile(file: File): Promise<DirectPlayerMediaUpload> {
  const preparedFile = await optimizePlayerImage(file);
  const signed = await getAlbumStickerUploadSignatureAction();
  if (!signed.success) throw new Error(signed.error);

  const uploadData = new FormData();
  uploadData.set("file", preparedFile);
  uploadData.set("api_key", signed.data.apiKey);
  uploadData.set("timestamp", String(signed.data.timestamp));
  uploadData.set("signature", signed.data.signature);
  uploadData.set("asset_folder", signed.data.assetFolder);
  uploadData.set("public_id_prefix", signed.data.publicIdPrefix);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.data.cloudName)}/image/upload`,
    { method: "POST", body: uploadData },
  );
  const result = await response.json() as CloudinaryUploadResponse;

  if (!response.ok || !result.public_id || typeof result.bytes !== "number") {
    throw new Error(result.error?.message || `No se pudo subir ${file.name}.`);
  }

  return {
    publicId: result.public_id,
    format: result.format,
    width: result.width,
    height: result.height,
    bytes: result.bytes,
  };
}
