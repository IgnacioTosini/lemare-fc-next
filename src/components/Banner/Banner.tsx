"use client";

import { useRef } from "react";
import Image from 'next/image';
import Link from 'next/link';
import { FiArrowRight, FiCalendar, FiUsers } from 'react-icons/fi';
import { useBannerAnimations } from './Banner.animations';
import './_banner.scss';

export const Banner = () => {
    const bannerRef = useRef<HTMLElement | null>(null);
    useBannerAnimations(bannerRef);

    return (
    <section className="banner" aria-labelledby="home-hero-title" ref={bannerRef}>
        <Image
            src="/lemare-team-hero.webp"
            alt="El plantel de Lemare FC saliendo a la cancha"
            className="bannerImage"
            fill
            priority
            quality={84}
            sizes="100vw"
        />
        <span className="bannerShade" aria-hidden="true" />
        <div className="bannerContent">
            <div className="bannerCopy">
                <p className="bannerEyebrow"><span /> Fútbol, equipo e identidad</p>
                <h1 id="home-hero-title">Lemare FC</h1>
                <p className="bannerLead">Una camiseta, un grupo y el compromiso de competir juntos en cada partido.</p>
                <div className="bannerActions">
                    <Link className="heroPrimaryAction" href="/plantel"><FiUsers /><span>Conocé al plantel</span><FiArrowRight /></Link>
                    <Link className="heroSecondaryAction" href="/partidos"><FiCalendar /><span>Próximos partidos</span></Link>
                </div>
            </div>
            <Link className="bannerNext" href="/partidos">
                <span>Próxima fecha</span>
                <strong>Seguí la agenda del equipo</strong>
                <FiArrowRight />
            </Link>
        </div>
    </section>
    );
};
