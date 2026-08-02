"use client";

import { FiArrowUpRight, FiCalendar, FiClock, FiPlay } from "react-icons/fi";
import { memo, useRef } from "react";
import Image from "next/image";
import type { Video } from "../../types";
import { useVideoModalAnimations } from "./VideoModal.animations";
import "./_videoModal.scss";

type VideoModalProps = {
    video: Video;
    featured?: boolean;
}

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(new Date(date))
    .replaceAll(".", "");

export const VideoModal = memo(({ video, featured = false }: VideoModalProps) => {
    const cardRef = useRef<HTMLElement | null>(null);
    useVideoModalAnimations(cardRef, featured, video.id);

    return (
        <article
          className={`videoItem${featured ? " videoItemFeatured" : ""}`}
          ref={cardRef}
        >
            <a href={video.url} target="_blank" rel="noopener noreferrer" className="videoLink">
                <div className="videoVisual">
                    <Image
                      src={video.thumbnail}
                      alt=""
                      fill
                      priority={featured}
                      fetchPriority={featured ? "high" : "auto"}
                      sizes={featured ? "(max-width: 900px) 100vw, 62vw" : "(max-width: 640px) 100vw, (max-width: 1050px) 50vw, 33vw"}
                    />
                    <span className="videoPlay" aria-hidden="true"><FiPlay /></span>
                    <span className="videoDuration"><FiClock aria-hidden="true" /> {video.duration}</span>
                </div>
                <div className="videoInfo">
                    {featured && <span className="videoKicker">Video destacado</span>}
                    <div className="videoLabels">
                      <p className="videoCreator">{video.creator}</p>
                      <span>{video.isShort ? "Short" : "Video"}</span>
                    </div>
                    <h2>{video.title}</h2>
                    <div className="videoMeta">
                      <span><FiCalendar aria-hidden="true" /> {formatDate(video.date)}</span>
                      <span className="videoWatch">Ver en YouTube <FiArrowUpRight aria-hidden="true" /></span>
                    </div>
                </div>
            </a>
        </article>
    )
});

VideoModal.displayName = 'VideoModal';
