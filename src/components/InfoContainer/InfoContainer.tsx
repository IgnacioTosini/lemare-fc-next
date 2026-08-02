"use client";

import { useRef } from "react";
import Image from 'next/image';
import Link from 'next/link';
import { FiArrowRight, FiArrowUpRight, FiInstagram, FiPlayCircle, FiUsers } from 'react-icons/fi';
import { useInfoContainerAnimations } from './InfoContainer.animations';
import './_infoContainer.scss';

export const InfoContainer = () => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    useInfoContainerAnimations(containerRef);

    return (
    <div className="infoContainer" ref={containerRef}>
        <section className="exploreSection" aria-labelledby="explore-title">
            <div className="exploreInner">
                <header className="exploreHeading">
                    <div><span>Dentro del club</span><h2 id="explore-title">Conocé Lemare FC</h2></div>
                    <p>El equipo, sus protagonistas y todo lo que pasa alrededor de cada partido.</p>
                </header>

                <div className="exploreGrid">
                    <Link className="exploreCard rosterCard" href="/plantel">
                        <div className="exploreVisual">
                            <Image src="/lemare-team-hero.webp" alt="Jugadores de Lemare FC entrando a la cancha" fill sizes="(max-width: 900px) 100vw, 32vw" />
                        </div>
                        <div className="exploreCardContent">
                            <span className="exploreCardIcon"><FiUsers /></span>
                            <p>El equipo</p>
                            <h3>Plantel</h3>
                            <span className="exploreDescription">Perfiles, posiciones, estadísticas y presentación de cada integrante.</span>
                            <strong>Conocer al plantel <FiArrowRight /></strong>
                        </div>
                    </Link>

                    <Link className="exploreCard mediaCard" href="/multimedia">
                        <div className="exploreVisual multimediaVisual">
                            <Image src="/lemare-multimedia.webp" alt="Producción audiovisual durante un partido de fútbol" fill sizes="(max-width: 900px) 100vw, 32vw" />
                            <FiPlayCircle aria-hidden="true" />
                        </div>
                        <div className="exploreCardContent">
                            <span className="exploreCardIcon"><FiPlayCircle /></span>
                            <p>Contenido del equipo</p>
                            <h3>Multimedia</h3>
                            <span className="exploreDescription">Videos, entrevistas y los mejores momentos dentro y fuera de la cancha.</span>
                            <strong>Ver multimedia <FiArrowRight /></strong>
                        </div>
                    </Link>
                </div>
            </div>
        </section>

        <section className="kitSection" aria-labelledby="kit-title">
            <div className="kitInner">
                <div className="kitCopy">
                    <p>Indumentaria oficial</p>
                    <h2 id="kit-title">Vestí nuestros colores</h2>
                    <span>La identidad de Lemare FC, dentro y fuera de la cancha. Conocé los conjuntos local y visitante diseñados por Drop.</span>
                    <Link className="kitAction" href="https://www.instagram.com/drop.extra/" target="_blank" rel="noopener noreferrer">
                        <FiInstagram /><span>Visitar Drop</span><FiArrowUpRight />
                    </Link>
                </div>

                <div className="kitGallery" aria-label="Conjuntos de Lemare FC">
                    <figure><Image src="/conjuntoLocalLemare.webp" alt="Conjunto local bordó y crema de Lemare FC" width={900} height={1600} sizes="(max-width: 700px) 82vw, 28vw" /><figcaption>Conjunto local</figcaption></figure>
                    <figure><Image src="/conjuntoVisitanteLemare.webp" alt="Conjunto visitante crema y bordó de Lemare FC" width={900} height={1600} sizes="(max-width: 700px) 82vw, 28vw" /><figcaption>Conjunto visitante</figcaption></figure>
                </div>
            </div>
        </section>
    </div>
    );
};
