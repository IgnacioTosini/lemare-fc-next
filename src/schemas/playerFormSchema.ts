import { setIn, type FormikErrors } from "formik";
import { playerInputSchema } from "@/schemas/actionSchemas";
import type { Player, PlayerImage, PlayerVideo } from "@/types";
import { Position } from "@/types/positions";
import { SocialMediaType } from "@/types/socialMedia";

export type PlayerFormValues = {
  id?: number;
  name: string;
  images?: (PlayerImage | File)[];
  presentationVideo?: PlayerVideo | File | null;
  number: number;
  birthDate: string;
  country: string;
  height: number;
  position: Position;
  description: string;
  active?: boolean;
  socialMedia?: Array<{
    id?: number;
    typeOfSocialMedia: SocialMediaType;
    url: string;
  }>;
};

const MAX_IMAGES = 5;
const MAX_VIDEO_SIZE = 15 * 1024 * 1024;

function normalizedName(value: string) {
  return value.trim().toLocaleLowerCase("es").replace(/\s+/g, " ");
}

function addError(
  errors: FormikErrors<PlayerFormValues>,
  path: Array<string | number>,
  message: string,
) {
  return setIn(errors, path.join("."), message) as FormikErrors<PlayerFormValues>;
}

export function createPlayerFormValidator(players: Player[], currentPlayerId?: number) {
  return (values: PlayerFormValues): FormikErrors<PlayerFormValues> => {
    const parsed = playerInputSchema.safeParse({
      name: values.name,
      number: Number(values.number),
      birthDate: values.birthDate,
      country: values.country,
      height: Number(values.height),
      position: values.position,
      description: values.description.trim() || null,
      active: values.active ?? true,
      socialMedia: (values.socialMedia ?? []).map(({ typeOfSocialMedia, url }) => ({ typeOfSocialMedia, url })),
    });
    let errors: FormikErrors<PlayerFormValues> = {};

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors = addError(errors, issue.path, issue.message);
      }
    }

    const duplicateName = players.some((player) => (
      player.id !== currentPlayerId && normalizedName(player.name) === normalizedName(values.name)
    ));
    if (duplicateName) errors = addError(errors, ["name"], "El nombre del integrante ya existe.");

    const duplicateNumber = players.some((player) => (
      player.id !== currentPlayerId && player.number === Number(values.number)
    ));
    if (duplicateNumber) errors = addError(errors, ["number"], "El dorsal ya está asignado a otro integrante.");

    const images = values.images ?? [];
    if (images.length > MAX_IMAGES) {
      errors = addError(errors, ["images"], `Solo se permiten ${MAX_IMAGES} imágenes por integrante.`);
    } else if (images.some((image) => image instanceof File ? !image.type.startsWith("image/") : !isPlayerImage(image))) {
      errors = addError(errors, ["images"], "Todas las imágenes deben tener un formato válido.");
    }

    const video = values.presentationVideo;
    if (video instanceof File && !video.type.startsWith("video/")) {
      errors = addError(errors, ["presentationVideo"], "El archivo debe ser un video válido.");
    } else if (video instanceof File && video.size > MAX_VIDEO_SIZE) {
      errors = addError(errors, ["presentationVideo"], "El video no puede superar los 15 MB.");
    } else if (video && !(video instanceof File) && !isPlayerVideo(video)) {
      errors = addError(errors, ["presentationVideo"], "El video guardado no tiene un formato válido.");
    }

    return errors;
  };
}

export function isPlayerImage(value: unknown): value is PlayerImage {
  return typeof value === "object"
    && value !== null
    && "url" in value
    && "publicId" in value
    && typeof (value as Pick<PlayerImage, "url">).url === "string"
    && typeof (value as Pick<PlayerImage, "publicId">).publicId === "string";
}

export function isPlayerVideo(value: unknown): value is PlayerVideo {
  return typeof value === "object"
    && value !== null
    && "videoUrl" in value
    && "publicId" in value
    && typeof (value as Pick<PlayerVideo, "videoUrl">).videoUrl === "string"
    && typeof (value as Pick<PlayerVideo, "publicId">).publicId === "string";
}
