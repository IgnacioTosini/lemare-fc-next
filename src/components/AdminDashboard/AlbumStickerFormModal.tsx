"use client";

import {
  createAlbumStickerAction,
  discardAlbumStickerUploadAction,
  updateAlbumStickerAction,
} from "@/actions/albumActions";
import { uploadAlbumStickerFile } from "@/lib/cloudinaryBrowserUpload";
import { publishSiteDataChange } from "@/lib/siteDataSync";
import type { AlbumSticker, AlbumStickerInput, Player } from "@/types";
import Image from "next/image";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { FiBookOpen, FiImage, FiSave, FiUploadCloud, FiX } from "react-icons/fi";
import { toast } from "react-toastify";

type Props = {
  sticker: AlbumSticker | null;
  players: Player[];
  onClose: () => void;
  onSaved: (sticker: AlbumSticker) => void;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export function AlbumStickerFormModal({ sticker, players, onClose, onSaved }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const previewUrl = useMemo(() => file ? URL.createObjectURL(file) : sticker?.imageUrl ?? null, [file, sticker]);

  useEffect(() => {
    return () => {
      if (file && previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl);
    };
  }, [file, previewUrl]);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => event.key === "Escape" && !saving && onClose();
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, [onClose, saving]);

  const chooseFile = (nextFile: File | undefined) => {
    if (!nextFile) return;
    if (!nextFile.type.startsWith("image/")) {
      toast.error("Seleccioná un archivo de imagen.");
      return;
    }
    if (nextFile.size > MAX_FILE_SIZE) {
      toast.error("La imagen no puede superar los 5 MB.");
      return;
    }
    setFile(nextFile);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sticker && !file) {
      toast.error("Seleccioná la imagen de la figurita.");
      return;
    }

    const data = new FormData(event.currentTarget);
    const payload: AlbumStickerInput = {
      playerId: Number(data.get("playerId")),
      title: String(data.get("title") ?? "").trim() || null,
      edition: String(data.get("edition") ?? "").trim(),
      sortOrder: Number(data.get("sortOrder") ?? 0),
      active: data.get("active") === "on",
    };

    setSaving(true);
    let upload = null;
    try {
      upload = file ? await uploadAlbumStickerFile(file) : null;
      const result = sticker
        ? await updateAlbumStickerAction(sticker.id, payload, upload)
        : await createAlbumStickerAction(payload, upload!);

      if (!result.success) {
        if (upload) await discardAlbumStickerUploadAction(upload);
        toast.error(result.error);
        return;
      }

      toast.success(sticker ? "Figurita actualizada." : "Figurita agregada al álbum.");
      onSaved(result.data);
      publishSiteDataChange("album");
      onClose();
    } catch (error) {
      if (upload) await discardAlbumStickerUploadAction(upload);
      toast.error(error instanceof Error ? error.message : "No se pudo guardar la figurita.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="adminModalBackdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && !saving && onClose()}>
      <section className="adminModal albumStickerModal" role="dialog" aria-modal="true" aria-labelledby="album-sticker-title">
        <header>
          <div><span>Colección</span><h2 id="album-sticker-title">{sticker ? "Editar figurita" : "Nueva figurita"}</h2><p>Asignala a una persona del plantel.</p></div>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Cerrar" title="Cerrar"><FiX /></button>
        </header>
        <form onSubmit={handleSubmit} className="adminForm albumStickerForm">
          <div className="albumStickerFormBody">
            <section className="albumStickerUploadSection">
              <div className="albumStickerPreview">
                {previewUrl ? (
                  <Image src={previewUrl} alt="Vista previa de la figurita" fill sizes="260px" unoptimized={previewUrl.startsWith("blob:")} />
                ) : (
                  <div><FiImage /><span>Sin imagen</span></div>
                )}
              </div>
              <label
                className={`albumStickerDropzone ${isDragOver ? "dragOver" : ""}`}
                onDragEnter={(event) => { event.preventDefault(); setIsDragOver(true); }}
                onDragOver={(event) => event.preventDefault()}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(event) => { event.preventDefault(); setIsDragOver(false); chooseFile(event.dataTransfer.files[0]); }}
              >
                <FiUploadCloud />
                <span>{file ? file.name : sticker ? "Reemplazar imagen" : "Seleccionar figurita"}</span>
                <small>JPG, PNG o WebP · máximo 5 MB</small>
                <input type="file" accept="image/*" onChange={(event) => chooseFile(event.target.files?.[0])} />
              </label>
            </section>

            <section className="albumStickerFields">
              <div className="albumStickerSectionTitle"><FiBookOpen /><div><h3>Datos de colección</h3><p>Jugador, edición y publicación</p></div></div>
              <div className="adminFormGrid">
                <label className="wide">Jugador
                  <select name="playerId" defaultValue={sticker?.playerId ?? ""} required>
                    <option value="" disabled>Seleccionar integrante</option>
                    {players.map((player) => <option key={player.id} value={player.id}>{player.name}{player.number ? ` · #${player.number}` : ""}</option>)}
                  </select>
                </label>
                <label>Edición<input name="edition" defaultValue={sticker?.edition ?? "Temporada 2026"} required minLength={2} maxLength={80} /></label>
                <label>Orden<input name="sortOrder" type="number" defaultValue={sticker?.sortOrder ?? 0} min={0} max={9999} required /></label>
                <label className="wide">Título opcional<input name="title" defaultValue={sticker?.title ?? ""} maxLength={120} placeholder="Ej. Primera edición" /></label>
                <label className="albumStickerVisibility wide">
                  <input name="active" type="checkbox" defaultChecked={sticker?.active ?? true} />
                  <span><strong>Visible en el álbum</strong><small>La figurita aparecerá en la página pública.</small></span>
                </label>
              </div>
            </section>
          </div>
          <footer>
            <button type="button" className="adminSecondaryButton" onClick={onClose} disabled={saving}>Cancelar</button>
            <button type="submit" className="adminPrimaryButton" disabled={saving}><FiSave /> {saving ? "Guardando..." : "Guardar figurita"}</button>
          </footer>
        </form>
      </section>
    </div>
  );
}
