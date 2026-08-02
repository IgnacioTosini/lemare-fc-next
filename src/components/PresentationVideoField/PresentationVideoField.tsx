"use client";

import type { PlayerVideo } from "@/types";
import { ChangeEvent, useEffect, useMemo } from "react";
import { FiFilm, FiRefreshCw, FiTrash2, FiUploadCloud } from "react-icons/fi";
import { toast } from "react-toastify";
import "./_presentationVideoField.scss";

type Props = {
  value: PlayerVideo | File | null;
  onChange: (video: File) => void;
  onRemove: () => void;
};

const MAX_VIDEO_SIZE = 15 * 1024 * 1024;

export function PresentationVideoField({ value, onChange, onRemove }: Props) {
  const existingVideo = value && !(value instanceof File) ? value : null;
  const previewUrl = useMemo(() => (
    value instanceof File ? URL.createObjectURL(value) : value?.videoUrl ?? null
  ), [value]);

  useEffect(() => () => {
    if (value instanceof File && previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl, value]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      toast.error("Selecciona un archivo de video válido.");
      return;
    }
    if (file.size > MAX_VIDEO_SIZE) {
      toast.error("El video no puede superar los 15 MB.");
      return;
    }
    onChange(file);
    event.target.value = "";
  };

  return (
    <section className="presentationVideoField">
      <div className="videoFieldHeading"><strong>Video de presentación</strong><span>Opcional</span></div>
      {previewUrl ? (
        <div className="videoPreview">
          <video src={previewUrl} poster={existingVideo?.posterUrl ?? undefined} controls muted playsInline preload="metadata" />
          <div className="videoPreviewActions">
            <label><FiRefreshCw /><span>Reemplazar</span><input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleChange} /></label>
            <button type="button" onClick={onRemove}><FiTrash2 /><span>Quitar</span></button>
          </div>
          <p>{value instanceof File ? `${value.name} · ${(value.size / 1024 / 1024).toFixed(1)} MB` : `${existingVideo?.format?.toUpperCase() ?? "VIDEO"}${existingVideo?.duration ? ` · ${existingVideo.duration.toFixed(1)} s` : ""}`}</p>
        </div>
      ) : (
        <label className="videoDropzone">
          <FiUploadCloud />
          <strong>Seleccionar video</strong>
          <span>MP4, WebM o MOV · máximo 15 MB</span>
          <input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={handleChange} />
        </label>
      )}
      <div className="videoFormatHint"><FiFilm /><span>Recomendado: vertical, entre 2 y 4 segundos.</span></div>
    </section>
  );
}
