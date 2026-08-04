"use client";

import type { AlbumSticker } from "@/types";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { FiArrowLeft, FiArrowRight, FiBookOpen, FiMaximize2, FiSearch, FiUsers, FiX } from "react-icons/fi";
import { useAlbumPageAnimations } from "./AlbumPage.animations";
import "./_albumPage.scss";

type Props = {
  initialStickers: AlbumSticker[];
  loadError: string | null;
};

export function AlbumPage({ initialStickers, loadError }: Props) {
  const pageRef = useRef<HTMLElement | null>(null);
  const [search, setSearch] = useState("");
  const [playerId, setPlayerId] = useState("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  useAlbumPageAnimations(pageRef, initialStickers.length);

  const players = useMemo(() => {
    const unique = new Map<number, AlbumSticker["player"]>();
    initialStickers.forEach((sticker) => unique.set(sticker.playerId, sticker.player));
    return [...unique.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [initialStickers]);

  const filteredStickers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("es");
    return initialStickers.filter((sticker) => (
      (playerId === "all" || sticker.playerId === Number(playerId))
      && (!query
        || sticker.player.name.toLocaleLowerCase("es").includes(query)
        || sticker.edition.toLocaleLowerCase("es").includes(query)
        || sticker.title?.toLocaleLowerCase("es").includes(query))
    ));
  }, [initialStickers, playerId, search]);

  const selectedIndex = filteredStickers.findIndex((sticker) => sticker.id === selectedId);
  const selectedSticker = selectedIndex >= 0 ? filteredStickers[selectedIndex] : null;

  const closeViewer = () => setSelectedId(null);
  const showRelativeSticker = (offset: number) => {
    if (!filteredStickers.length) return;
    const nextIndex = (selectedIndex + offset + filteredStickers.length) % filteredStickers.length;
    setSelectedId(filteredStickers[nextIndex].id);
  };

  useEffect(() => {
    if (!selectedSticker) return;
    const previousOverflow = document.body.style.overflow;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeViewer();
      if (event.key === "ArrowLeft") showRelativeSticker(-1);
      if (event.key === "ArrowRight") showRelativeSticker(1);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  });

  const clearFilters = () => { setSearch(""); setPlayerId("all"); };

  return (
    <section className="albumPage" ref={pageRef}>
      <header className="albumIntro">
        <span className="albumEyebrow"><FiBookOpen /> Colección oficial</span>
        <div className="albumIntroLayout">
          <h1>El álbum de Lemare FC</h1>
          <div className="albumIntroCopy">
            <p>Cada integrante, una historia. Explorá las figuritas del equipo y encontrá a tus jugadores favoritos.</p>
            <dl>
              <div><dt>Figuritas</dt><dd>{initialStickers.length}</dd></div>
              <div><dt>Integrantes</dt><dd>{players.length}</dd></div>
            </dl>
          </div>
        </div>
      </header>

      <div className="albumCollection">
        <section className="albumControls" aria-label="Filtros del álbum">
          <label className="albumSearch"><FiSearch /><span className="srOnly">Buscar figuritas</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar jugador, edición o título" /></label>
          <label className="albumPlayerFilter"><FiUsers /><span>Jugador</span><select value={playerId} onChange={(event) => setPlayerId(event.target.value)}><option value="all">Todos los jugadores</option>{players.map((player) => <option key={player.id} value={player.id}>{player.name}</option>)}</select></label>
          {(search || playerId !== "all") && <button className="albumClearFilters" type="button" onClick={clearFilters}><FiX /> Limpiar</button>}
        </section>

        <div className="albumCollectionHeading">
          <div><span>Archivo del club</span><h2>Figuritas de la colección</h2></div>
          <p aria-live="polite"><strong>{filteredStickers.length}</strong> {filteredStickers.length === 1 ? "figurita" : "figuritas"}</p>
        </div>

        {filteredStickers.length ? (
          <div className="albumGrid">
            {filteredStickers.map((sticker, index) => (
              <button key={sticker.id} type="button" className="albumStickerCard" onClick={() => setSelectedId(sticker.id)} aria-label={`Ampliar figurita de ${sticker.player.name}`}>
                <span className="albumStickerIndex">{String(index + 1).padStart(2, "0")}</span>
                <span className="albumStickerImage">
                  <Image src={sticker.imageUrl} alt={`Figurita de ${sticker.player.name}`} fill sizes="(max-width: 560px) calc(100vw - 32px), (max-width: 900px) 44vw, 270px" quality={84} />
                  <span className="albumStickerZoom" aria-hidden="true"><FiMaximize2 /></span>
                </span>
                <span className="albumStickerCaption">
                  <span><small>{sticker.edition}</small><strong>{sticker.player.name}</strong></span>
                  <span className="albumStickerNumber">{sticker.player.number ? `#${sticker.player.number}` : "LF"}</span>
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="albumEmptyState"><FiBookOpen /><h2>{loadError ? "No pudimos abrir el álbum" : initialStickers.length ? "No encontramos esa figurita" : "El álbum está por comenzar"}</h2><p>{loadError ? "Intentá nuevamente en unos minutos." : initialStickers.length ? "Probá con otro jugador o limpiá los filtros." : "Las primeras figuritas van a aparecer muy pronto."}</p>{initialStickers.length > 0 && <button type="button" onClick={clearFilters}>Ver toda la colección</button>}</div>
        )}
      </div>

      {selectedSticker && (
        <div className="albumViewerBackdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && closeViewer()}>
          <section className="albumViewer" role="dialog" aria-modal="true" aria-label={`Figurita de ${selectedSticker.player.name}`}>
            <header><div><span>{selectedSticker.edition}</span><h2>{selectedSticker.player.name}</h2></div><button type="button" onClick={closeViewer} aria-label="Cerrar visor" title="Cerrar"><FiX /></button></header>
            <div className="albumViewerImage"><Image src={selectedSticker.imageUrl} alt={`Figurita ampliada de ${selectedSticker.player.name}`} fill sizes="(max-width: 700px) 92vw, 520px" quality={84} priority /></div>
            <footer>
              <p>{selectedSticker.title || selectedSticker.player.position || "Colección Lemare FC"}<span>{selectedIndex + 1} / {filteredStickers.length}</span></p>
              {filteredStickers.length > 1 && <div><button type="button" onClick={() => showRelativeSticker(-1)} aria-label="Figurita anterior" title="Anterior"><FiArrowLeft /></button><button type="button" onClick={() => showRelativeSticker(1)} aria-label="Figurita siguiente" title="Siguiente"><FiArrowRight /></button></div>}
            </footer>
          </section>
        </div>
      )}
    </section>
  );
}
