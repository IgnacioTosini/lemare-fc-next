"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  FiChevronLeft,
  FiChevronRight,
  FiPlus,
  FiSearch,
  FiYoutube,
} from "react-icons/fi";
import type { Video } from "@/types";
import { VideoModal } from "../VideoModal/VideoModal";
import { useVideoGalleryAnimations } from "./VideoGallery.animations";
import "./_videoGallery.scss";

type VideoGalleryProps = {
  initialVideos: Video[];
  error: string | null;
};

type FormatFilter = "all" | "videos" | "shorts";

const PAGE_SIZE = 12;
const FEATURED_INTERVAL = 7000;
const CHANNEL_URLS = [
  "https://www.youtube.com/@santiagotosini",
  "https://www.youtube.com/@lucanivio",
];
const FORMAT_OPTIONS: Array<{ value: FormatFilter; label: string }> = [
  { value: "all", label: "Todo" },
  { value: "videos", label: "Videos" },
  { value: "shorts", label: "Shorts" },
];

export const VideoGallery = ({ initialVideos, error }: VideoGalleryProps) => {
  const galleryRef = useRef<HTMLElement | null>(null);
  const [query, setQuery] = useState("");
  const [activeCreator, setActiveCreator] = useState("Todos");
  const [activeFormat, setActiveFormat] = useState<FormatFilter>("all");
  const [activeFeaturedIndex, setActiveFeaturedIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const creators = useMemo(
    () => ["Todos", ...new Set(initialVideos.map((video) => video.creator))],
    [initialVideos],
  );

  const filteredVideos = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase("es");

    return initialVideos.filter((video) => {
      const matchesCreator =
        activeCreator === "Todos" || video.creator === activeCreator;
      const matchesFormat =
        activeFormat === "all" ||
        (activeFormat === "shorts" && video.isShort) ||
        (activeFormat === "videos" && !video.isShort);
      const matchesQuery =
        !normalizedQuery ||
        video.title.toLocaleLowerCase("es").includes(normalizedQuery) ||
        video.creator.toLocaleLowerCase("es").includes(normalizedQuery);

      return matchesCreator && matchesFormat && matchesQuery;
    });
  }, [activeCreator, activeFormat, initialVideos, query]);

  const featuredVideos = useMemo(() => {
    const seenCreators = new Set<string>();

    return filteredVideos.filter((video) => {
      if (seenCreators.has(video.creator)) return false;
      seenCreators.add(video.creator);
      return true;
    });
  }, [filteredVideos]);

  const featuredIndex = featuredVideos.length
    ? activeFeaturedIndex % featuredVideos.length
    : 0;
  const featuredVideo = featuredVideos[featuredIndex];
  const featuredIds = useMemo(
    () => new Set(featuredVideos.map((video) => video.id)),
    [featuredVideos],
  );
  const remainingVideos = filteredVideos.filter(
    (video) => !featuredIds.has(video.id),
  );
  const visibleVideos = remainingVideos.slice(0, visibleCount);
  const visibleVideoKey = visibleVideos.map((video) => video.id).join("|");

  useVideoGalleryAnimations(
    galleryRef,
    visibleVideoKey,
    featuredVideo?.id ?? "",
  );

  useEffect(() => {
    if (activeCreator !== "Todos" || featuredVideos.length < 2) return;

    const interval = window.setInterval(() => {
      setActiveFeaturedIndex((current) => current + 1);
    }, FEATURED_INTERVAL);

    return () => window.clearInterval(interval);
  }, [activeCreator, featuredVideos.length]);

  const selectFormat = (format: FormatFilter) => {
    setActiveFormat(format);
    setActiveFeaturedIndex(0);
    setVisibleCount(PAGE_SIZE);
  };

  const selectCreator = (creator: string) => {
    setActiveCreator(creator);
    setActiveFeaturedIndex(0);
    setVisibleCount(PAGE_SIZE);
  };

  const showPreviousFeatured = () => {
    setActiveFeaturedIndex((current) => {
      const normalized = current % featuredVideos.length;
      return (normalized - 1 + featuredVideos.length) % featuredVideos.length;
    });
  };

  const showNextFeatured = () => {
    setActiveFeaturedIndex((current) => (current + 1) % featuredVideos.length);
  };

  if (error && initialVideos.length === 0) {
    return (
      <section className="videoEmptyState" aria-live="polite">
        <FiYoutube aria-hidden="true" />
        <h2>Los videos siguen en YouTube</h2>
        <p>{error} Podés visitar nuestros canales mientras lo resolvemos.</p>
        <div className="videoChannelLinks">
          {CHANNEL_URLS.map((url, index) => (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              Canal {index + 1}
            </a>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      className="multimediaContent"
      aria-label="Videos de Lemare FC"
      ref={galleryRef}
    >
      <div className="videoToolbar">
        <div className="videoFilterGroups">
          <div className="videoFilterGroup">
            <span>Canal</span>
            <div className="videoFilters" aria-label="Filtrar por canal">
              {creators.map((creator) => (
                <button
                  key={creator}
                  type="button"
                  className={activeCreator === creator ? "isActive" : ""}
                  onClick={() => selectCreator(creator)}
                  aria-pressed={activeCreator === creator}
                >
                  {creator}
                </button>
              ))}
            </div>
          </div>

          <div className="videoFilterGroup">
            <span>Formato</span>
            <div className="videoFilters" aria-label="Filtrar por formato">
              {FORMAT_OPTIONS.map((format) => (
                <button
                  key={format.value}
                  type="button"
                  className={activeFormat === format.value ? "isActive" : ""}
                  onClick={() => selectFormat(format.value)}
                  aria-pressed={activeFormat === format.value}
                >
                  {format.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <label className="videoSearch">
          <FiSearch aria-hidden="true" />
          <span className="srOnly">Buscar videos</span>
          <input
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            placeholder="Buscar videos"
          />
        </label>
      </div>

      {featuredVideo ? (
        <>
          <div className="featuredStage">
            <div key={featuredVideo.id} className="featuredSlide">
              <VideoModal video={featuredVideo} featured />
            </div>

            {featuredVideos.length > 1 && (
              <div className="featuredNavigation" aria-label="Videos destacados">
                <div className="featuredCreators">
                  {featuredVideos.map((video, index) => (
                    <button
                      key={video.id}
                      type="button"
                      className={featuredIndex === index ? "isActive" : ""}
                      onClick={() => setActiveFeaturedIndex(index)}
                      aria-pressed={featuredIndex === index}
                    >
                      <span aria-hidden="true" />
                      {video.creator}
                    </button>
                  ))}
                </div>

                <div className="featuredArrows">
                  <span>{featuredIndex + 1} / {featuredVideos.length}</span>
                  <button
                    type="button"
                    onClick={showPreviousFeatured}
                    aria-label="Video destacado anterior"
                    title="Anterior"
                  >
                    <FiChevronLeft aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={showNextFeatured}
                    aria-label="Siguiente video destacado"
                    title="Siguiente"
                  >
                    <FiChevronRight aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {remainingVideos.length > 0 && (
            <div className="videoGalleryHeader">
              <div>
                <span>Últimas publicaciones</span>
                <h2>Más del equipo</h2>
              </div>
              <p>{filteredVideos.length} publicaciones</p>
            </div>
          )}

          <div className="videoGallery">
            {visibleVideos.map((video) => (
              <VideoModal key={video.id} video={video} />
            ))}
          </div>

          {visibleCount < remainingVideos.length && (
            <button
              type="button"
              className="videoLoadMore"
              onClick={() => setVisibleCount((current) => current + PAGE_SIZE)}
            >
              <FiPlus aria-hidden="true" />
              Mostrar más
            </button>
          )}
        </>
      ) : (
        <div className="videoNoResults" aria-live="polite">
          <FiSearch aria-hidden="true" />
          <h2>No encontramos coincidencias</h2>
          <p>Probá con otro título, formato o canal.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveCreator("Todos");
              setActiveFormat("all");
              setActiveFeaturedIndex(0);
              setVisibleCount(PAGE_SIZE);
            }}
          >
            Limpiar filtros
          </button>
        </div>
      )}
    </section>
  );
};
