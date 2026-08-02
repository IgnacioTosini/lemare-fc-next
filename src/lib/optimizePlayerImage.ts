const MAX_IMAGE_DIMENSION = 1600;
const WEBP_QUALITY = 0.82;
const MIN_SIZE_TO_OPTIMIZE = 350 * 1024;

function optimizedFileName(name: string) {
  const baseName = name.replace(/\.[^.]+$/, "") || "player-image";
  return `${baseName}.webp`;
}

export async function optimizePlayerImage(file: File): Promise<File> {
  if (
    !file.type.startsWith("image/")
    || file.type === "image/gif"
    || file.type === "image/svg+xml"
    || (file.type === "image/webp" && file.size < MIN_SIZE_TO_OPTIMIZE)
  ) {
    return file;
  }

  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");

    if (!context) {
      image.close();
      return file;
    }

    context.drawImage(image, 0, 0, width, height);
    image.close();
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/webp", WEBP_QUALITY);
    });

    if (!blob || blob.size >= file.size) return file;
    return new File([blob], optimizedFileName(file.name), {
      type: "image/webp",
      lastModified: file.lastModified,
    });
  } catch {
    return file;
  }
}
