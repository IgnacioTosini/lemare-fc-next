"use client";

import { useRef } from "react";
import type { Video } from "@/types";
import { VideoGallery } from "@/components/VideoGallery/VideoGallery";
import { useMultimediaPageAnimations } from "./MultimediaPage.animations";
import "./_multimediaPage.scss";

type MultimediaPageProps = {
  videos: Video[];
  error: string | null;
};

export const MultimediaPage = ({ videos, error }: MultimediaPageProps) => {
  const pageRef = useRef<HTMLElement | null>(null);
  useMultimediaPageAnimations(pageRef);

  return (
    <section className="multimediaPage" ref={pageRef}>
      <header className="multimediaPageHeader">
        <div>
          <span className="multimediaEyebrow">Lemare en pantalla</span>
          <h1>Multimedia</h1>
        </div>
        <p>
          Partidos, desafíos y momentos del equipo reunidos desde nuestros canales
          oficiales.
        </p>
      </header>

      <VideoGallery initialVideos={videos} error={error} />
    </section>
  );
};
