"use client";

import { useRef } from "react";
import Image from 'next/image';
import Link from 'next/link';
import { FiArrowUp, FiArrowUpRight } from 'react-icons/fi';
import { FaInstagram, FaTiktok, FaYoutube } from 'react-icons/fa';
import { navLinks } from '../../types/navLinks';
import { useFooterAnimations } from './Footer.animations';
import './_footer.scss';

const socialLinks = [
    { label: 'Instagram', detail: '@lemarefc', href: 'https://www.instagram.com/lemarefc/', icon: FaInstagram },
    { label: 'TikTok', detail: '@lucaysanti_', href: 'https://www.tiktok.com/@lucaysanti_', icon: FaTiktok },
    { label: 'YouTube', detail: 'Santiago Tosini', href: 'https://www.youtube.com/@santiagotosini', icon: FaYoutube },
    { label: 'YouTube', detail: 'Luca Nivio', href: 'https://www.youtube.com/@lucaanivio', icon: FaYoutube },
];

export const Footer = () => {
    const footerRef = useRef<HTMLElement | null>(null);
    useFooterAnimations(footerRef);

    return (
    <footer className="siteFooter" ref={footerRef}>
        <div className="footerInner">
            <div className="footerMain">
                <section className="footerBrand" aria-labelledby="footer-brand-title">
                    <Link className="footerBrandLink" href="/" aria-label="Lemare FC, inicio">
                        <span><Image src="/escudoDelLemareFC.webp" alt="" width={54} height={54} /></span>
                        <div><strong id="footer-brand-title">LEMARE FC</strong><small>Club de fútbol</small></div>
                    </Link>
                    <p>Un equipo unido por la competencia, la amistad y el orgullo de defender nuestros colores.</p>
                </section>

                <nav className="footerNavigation" aria-label="Navegación del pie de página">
                    <p className="footerTitle">Secciones</p>
                    <ul>
                        {navLinks.map((link) => <li key={link.to}><Link href={link.to}>{link.label}<FiArrowUpRight /></Link></li>)}
                    </ul>
                </nav>

                <section className="footerCommunity" aria-labelledby="footer-community-title">
                    <p className="footerTitle" id="footer-community-title">Comunidad</p>
                    <ul>
                        {socialLinks.map(({ label, detail, href, icon: Icon }) => (
                            <li key={`${label}-${detail}`}>
                                <Link href={href} target="_blank" rel="noopener noreferrer" aria-label={`${label}: ${detail}`}>
                                    <Icon /><span><small>{label}</small><strong>{detail}</strong></span><FiArrowUpRight />
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>

            <div className="footerBottom">
                <p>© {new Date().getFullYear()} Lemare FC. Todos los derechos reservados.</p>
                <p>Diseño y desarrollo <strong>Ignacio Tosini</strong></p>
                <Link className="footerBackToTop" href="#site-top" aria-label="Volver arriba" title="Volver arriba"><FiArrowUp /></Link>
            </div>
        </div>
    </footer>
    );
};
