"use client";

import { deleteAlbumStickerAction, getAdminAlbumStickersAction } from "@/actions/albumActions";
import { subscribeToSiteDataChanges, publishSiteDataChange } from "@/lib/siteDataSync";
import type { AlbumSticker, Player } from "@/types";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FiBookOpen, FiEdit2, FiPlus, FiSearch, FiTrash2, FiX } from "react-icons/fi";
import { toast } from "react-toastify";
import { AlbumStickerFormModal } from "./AlbumStickerFormModal";
import "./_adminAlbumPanel.scss";

type Props = {
  players: Player[];
  initialStickers: AlbumSticker[];
  initialError: string | null;
};

function sortStickers(stickers: AlbumSticker[]) {
  return [...stickers].sort((a, b) => a.sortOrder - b.sortOrder || a.player.name.localeCompare(b.player.name));
}

export function AdminAlbumPanel({ players, initialStickers, initialError }: Props) {
  const [stickers, setStickers] = useState(() => sortStickers(initialStickers));
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);
  const [editingSticker, setEditingSticker] = useState<AlbumSticker | null | undefined>(undefined);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [playerId, setPlayerId] = useState("");
  const [edition, setEdition] = useState("");
  const [status, setStatus] = useState("");

  const loadStickers = useCallback(async () => {
    setLoading(true);
    const result = await getAdminAlbumStickersAction();
    if (result.success) {
      setStickers(sortStickers(result.data));
      setError(null);
    } else {
      setError(result.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => subscribeToSiteDataChanges((change, source) => {
    if (source === "broadcast" && change.scope === "album") void loadStickers();
  }), [loadStickers]);

  const editions = useMemo(() => [...new Set(stickers.map((sticker) => sticker.edition))].sort(), [stickers]);
  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("es");
    return stickers.filter((sticker) => (
      (!query || sticker.player.name.toLocaleLowerCase("es").includes(query) || sticker.title?.toLocaleLowerCase("es").includes(query))
      && (!playerId || sticker.playerId === Number(playerId))
      && (!edition || sticker.edition === edition)
      && (!status || sticker.active === (status === "active"))
    ));
  }, [edition, playerId, search, status, stickers]);

  const activeFilterCount = [search, playerId, edition, status].filter(Boolean).length;
  const clearFilters = () => { setSearch(""); setPlayerId(""); setEdition(""); setStatus(""); };

  const handleSaved = (saved: AlbumSticker) => {
    setStickers((current) => sortStickers(current.some((sticker) => sticker.id === saved.id)
      ? current.map((sticker) => sticker.id === saved.id ? saved : sticker)
      : [...current, saved]));
  };

  const handleDelete = async (sticker: AlbumSticker) => {
    if (!window.confirm(`¿Eliminar la figurita de ${sticker.player.name}? Esta acción también borrará la imagen.`)) return;
    setDeletingId(sticker.id);
    const result = await deleteAlbumStickerAction(sticker.id);
    setDeletingId(null);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    setStickers((current) => current.filter((item) => item.id !== sticker.id));
    publishSiteDataChange("album");
    toast.success("Figurita eliminada.");
  };

  return (
    <section className="adminDataSection adminAlbumPanel">
      <div className="adminToolbar albumAdminToolbar">
        <div className="adminSearch"><FiSearch /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar jugador o título" /></div>
        <div className="albumAdminResult"><strong>{filtered.length}</strong> de {stickers.length}</div>
        <button className="adminPrimaryButton" type="button" onClick={() => setEditingSticker(null)}><FiPlus /> Añadir figurita</button>
      </div>

      {error && <p className="adminInlineError">{error}</p>}

      <div className="adminTableWrap">
        <table className="adminTable filterableAdminTable albumAdminTable">
          <thead>
            <tr className="adminTableHeadingRow"><th>Figurita</th><th>Jugador</th><th>Edición</th><th>Orden</th><th>Estado</th><th>Actualizada</th><th>Acciones</th></tr>
            <tr className="matchTableFilterRow">
              <th data-label="Figurita"><span className="albumFilterHint"><FiBookOpen /> Colección</span></th>
              <th data-label="Jugador"><select value={playerId} onChange={(event) => setPlayerId(event.target.value)} aria-label="Filtrar por jugador"><option value="">Todos</option>{players.map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}</select></th>
              <th data-label="Edición"><select value={edition} onChange={(event) => setEdition(event.target.value)} aria-label="Filtrar por edición"><option value="">Todas</option>{editions.map((value) => <option key={value}>{value}</option>)}</select></th>
              <th data-label="Orden"><span className="albumFilterHint">Ascendente</span></th>
              <th data-label="Estado"><select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filtrar por estado"><option value="">Todos</option><option value="active">Visible</option><option value="inactive">Oculta</option></select></th>
              <th data-label="Actualizada"><span className="albumFilterHint">Más reciente</span></th>
              <th data-label="Acciones"><button className="clearTableFilters" type="button" disabled={activeFilterCount === 0} onClick={clearFilters} title="Limpiar filtros" aria-label="Limpiar filtros"><FiX /></button></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((sticker) => (
              <tr key={sticker.id}>
                <td data-label="Figurita"><div className="albumAdminThumb"><Image src={sticker.imageUrl} alt="" fill sizes="58px" /></div></td>
                <td data-label="Jugador"><strong>{sticker.player.name}</strong><span>{sticker.player.position ?? "Sin posición"}{sticker.player.number ? ` · #${sticker.player.number}` : ""}</span></td>
                <td data-label="Edición">{sticker.edition}{sticker.title && <span>{sticker.title}</span>}</td>
                <td data-label="Orden">{sticker.sortOrder}</td>
                <td data-label="Estado"><span className={`matchStatus ${sticker.active ? "played" : "cancelled"}`}>{sticker.active ? "Visible" : "Oculta"}</span></td>
                <td data-label="Actualizada">{new Intl.DateTimeFormat("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(sticker.updatedAt))}</td>
                <td data-label="Acciones"><div className="adminRowActions"><button type="button" onClick={() => setEditingSticker(sticker)} title="Editar figurita" aria-label={`Editar figurita de ${sticker.player.name}`}><FiEdit2 /></button><button className="danger" type="button" onClick={() => void handleDelete(sticker)} disabled={deletingId === sticker.id} title="Eliminar figurita" aria-label={`Eliminar figurita de ${sticker.player.name}`}><FiTrash2 /></button></div></td>
              </tr>
            ))}
            {!loading && filtered.length === 0 && <tr><td colSpan={7} className="adminTableEmpty">{stickers.length ? "No hay figuritas que coincidan con los filtros." : "Todavía no cargaste figuritas."}</td></tr>}
            {loading && <tr><td colSpan={7} className="adminTableEmpty">Cargando figuritas...</td></tr>}
          </tbody>
        </table>
      </div>

      {editingSticker !== undefined && <AlbumStickerFormModal sticker={editingSticker} players={players} onClose={() => setEditingSticker(undefined)} onSaved={handleSaved} />}
    </section>
  );
}
