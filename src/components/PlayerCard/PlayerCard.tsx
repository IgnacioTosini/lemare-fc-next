"use client";

import { memo, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Player } from '../../types';
import { MorePlayerInfo } from '../MorePlayerInfo/MorePlayerInfo';
import { CustomListSocialMedia } from '../CustomListSocialMedia/CustomListSocialMedia';
import { NavLinks } from '../../types/navLinks';
import { FiArrowUpRight, FiPlay } from 'react-icons/fi';
import './_playerCard.scss';

type PlayerCardProps = {
    player: Player;
    mediaOnly?: boolean;
    priority?: boolean;
};

export const PlayerCard = memo(({ player, mediaOnly = false, priority = false }: PlayerCardProps) => {
    const pathname = usePathname();
    const showMorePlayerInfo = pathname.includes(`/${NavLinks.PLANTEL.toLocaleLowerCase()}/${player.id}`);

    const [mainImage, setmainImage] = useState(player.images[0]);
    const [videoStarted, setVideoStarted] = useState(false);
    const [videoFinished, setVideoFinished] = useState(false);
    const [hasPlayedPresentation, setHasPlayedPresentation] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
        if (!videoStarted || videoFinished) return;
        void videoRef.current?.play().catch(() => undefined);
    }, [videoFinished, videoStarted]);

    useEffect(() => {
        if (!videoFinished) return;

        const resetTimer = window.setTimeout(() => {
            if (videoRef.current) videoRef.current.currentTime = 0;
            setVideoStarted(false);
            setVideoFinished(false);
        }, 2000);

        return () => window.clearTimeout(resetTimer);
    }, [videoFinished]);

    const startPresentation = (manual = false) => {
        if (!player.presentationVideo || videoStarted || videoFinished) return;
        if (!manual && hasPlayedPresentation) return;
        if (!manual && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        setHasPlayedPresentation(true);
        setVideoStarted(true);
    };

    const handleChangeMainImage = (index: number) => {
        videoRef.current?.pause();
        setVideoStarted(false);
        setVideoFinished(false);
        setmainImage(player.images[index]);
    }

    const baseImageUrl = mainImage?.url || '/siluetaJugador.jpg';
    const mediaAspectRatio = mainImage?.width && mainImage.height
        ? `${mainImage.width} / ${mainImage.height}`
        : '4 / 5';
    const finalPosterUrl = player.presentationVideo?.posterUrl;
    const showVideo = Boolean(player.presentationVideo && videoStarted && (!videoFinished || !finalPosterUrl));
    const showFinalPoster = Boolean(videoFinished && finalPosterUrl);

    const cardContent = (
        <>
            <div
                className="playerImageContainer"
                style={{ aspectRatio: mediaAspectRatio }}
            >
                {showVideo && player.presentationVideo ? (
                    <video
                        ref={videoRef}
                        className="playerImage playerPresentationVideo"
                        src={player.presentationVideo.videoUrl}
                        poster={baseImageUrl}
                        muted
                        playsInline
                        preload="metadata"
                        onEnded={() => setVideoFinished(true)}
                    />
                ) : player.images.length > 0 || finalPosterUrl ? (
                    <div className='galleryImage'>
                        <Image
                            key={videoFinished && finalPosterUrl ? finalPosterUrl : mainImage?.id ?? 'fallback'}
                            src={videoFinished && finalPosterUrl ? finalPosterUrl : baseImageUrl}
                            alt={videoFinished ? `${player.name} en su pose final` : player.name}
                            className={`playerImage${showFinalPoster ? ' playerPresentationPoster' : ''}`}
                            width={480}
                            height={600}
                            quality={84}
                            priority={priority}
                            fetchPriority={priority ? "high" : "auto"}
                            sizes="(max-width: 520px) calc(100vw - 32px), (max-width: 1000px) 33vw, 280px"
                        />
                    </div>
                ) : (
                    <Image className="noImage" src="/siluetaJugador.jpg" alt="Sin imagen" width={480} height={600} />
                )}

                {player.presentationVideo && !videoStarted && (
                    <button
                        type="button"
                        className="presentationBadge"
                        title={hasPlayedPresentation ? 'Volver a reproducir' : 'Reproducir presentación'}
                        aria-label={`${hasPlayedPresentation ? 'Volver a reproducir' : 'Reproducir presentación'} de ${player.name}`}
                        onClick={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            startPresentation(true);
                        }}
                    >
                        <FiPlay />
                    </button>
                )}
            </div>
            {showMorePlayerInfo && (
                <ul className='otherImages'>
                    {player.images.map((image, index) => (
                        <li key={image.id} className='secondaryImage'>
                            <button
                                type="button"
                                className={mainImage?.id === image.id ? 'active' : ''}
                                aria-label={`Ver imagen ${index + 1} de ${player.name}`}
                                aria-pressed={mainImage?.id === image.id}
                                onClick={() => handleChangeMainImage(index)}
                            >
                                <Image src={image.url} alt="" width={80} height={80} sizes="80px" quality={84} />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            {!mediaOnly && (
                <div className='playerInfo'>
                    <div className="playerInfoCopy">
                        <p className="playerPosition">{player.position}</p>
                        <h2>{player.name}</h2>
                    </div>
                    {!showMorePlayerInfo && (
                        <span className="profileArrow" aria-hidden="true"><FiArrowUpRight /></span>
                    )}
                </div>
            )}
            {showMorePlayerInfo && !mediaOnly && (
                <section className='playerInfoExpanded'>
                    <MorePlayerInfo player={player} />
                    <CustomListSocialMedia socialMedia={player.socialMedia || []} />
                </section>
            )}
        </>
    );

    return (
        showMorePlayerInfo ? (
            <div
                className={`playerCard expanded individualCard ${mediaOnly ? 'mediaOnly' : 'rainbow-shadow'} ${player.presentationVideo ? 'hasPresentation' : ''}`}
                onMouseEnter={() => startPresentation()}
            >
                {cardContent}
            </div>
        ) : (
            <article
                className={`playerCard rosterPlayerCard ${player.presentationVideo ? 'hasPresentation' : ''}`}
                onMouseEnter={() => startPresentation()}
            >
                {cardContent}
                <Link
                    href={`/plantel/${player.id}`}
                    aria-label={`Ver perfil de ${player.name}`}
                    className="playerCardProfileLink"
                />
            </article>
        )
    );
});

PlayerCard.displayName = 'PlayerCard';
