"use client";

import { useEffect, useRef, useState } from 'react';
import Link from "next/link";
import Image from "next/image";
import { FiMenu, FiMoon, FiSun, FiX } from "react-icons/fi";
import { MenuHamburguesa } from '../MenuHamburguesa/MenuHamburguesa';
import { Navbar } from '../Navbar/Navbar';
import { useThemeContext } from '../../context/themeContext';
import { useHeaderAnimations } from './Header.animations';

import './_header.scss';

export const Header = () => {
    const headerRef = useRef<HTMLElement | null>(null);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const { theme, toggleTheme } = useThemeContext();
    useHeaderAnimations(headerRef, `${theme}-${isMenuOpen}`);

    useEffect(() => {
        if (!isMenuOpen) return;
        const previousOverflow = document.body.style.overflow;
        const handleEscape = (event: KeyboardEvent) => event.key === 'Escape' && setIsMenuOpen(false);
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', handleEscape);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleEscape);
        };
    }, [isMenuOpen]);

    return (
        <>
            <header className="header" id="site-top" ref={headerRef}>
                <div className="headerInner">
                    <Link href="/" className="logoLink" aria-label="Lemare FC, inicio">
                        <Image src="/escudoDelLemareFC.webp" alt="" className="logo" width={48} height={48} priority />
                        <span className="headerBrand"><strong>LEMARE FC</strong><small>Club de fútbol</small></span>
                    </Link>
                    <div className="headerLinks">
                        <Navbar />
                        <div className="headerActions">
                            <button className="themeToggle" type="button" onClick={toggleTheme} aria-label={theme === 'light' ? "Cambiar a modo oscuro" : "Cambiar a modo claro"} title={theme === 'light' ? "Modo oscuro" : "Modo claro"}>
                                {theme === 'light' ? <FiMoon /> : <FiSun />}
                            </button>
                            <button className="menuToggle" type="button" onClick={() => setIsMenuOpen((open) => !open)} aria-expanded={isMenuOpen} aria-controls="site-mobile-menu" aria-label={isMenuOpen ? "Cerrar menú" : "Abrir menú"}>
                                {isMenuOpen ? <FiX /> : <FiMenu />}
                            </button>
                        </div>
                    </div>
                </div>
            </header>
            <MenuHamburguesa isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
        </>
    );
};
