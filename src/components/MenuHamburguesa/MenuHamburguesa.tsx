"use client";

import Link from 'next/link';
import { useRef } from 'react';
import { usePathname } from 'next/navigation';
import { FiArrowUpRight, FiX } from 'react-icons/fi';
import { navLinks } from '../../types/navLinks';
import { useMenuHamburguesaAnimations } from './MenuHamburguesa.animations';
import './_menuHamburguesa.scss';

type MenuHamburguesaProps = {
    isOpen: boolean;
    onClose: () => void;
};

export const MenuHamburguesa = ({ isOpen, onClose }: MenuHamburguesaProps) => {
    const menuRef = useRef<HTMLDivElement | null>(null);
    const pathname = usePathname();
    useMenuHamburguesaAnimations(menuRef, isOpen);

    return (
        <div className={`menuHamburguesa ${isOpen ? 'open' : ''}`} aria-hidden={!isOpen} ref={menuRef}>
            <button className="mobileMenuBackdrop" type="button" onClick={onClose} tabIndex={isOpen ? 0 : -1} aria-label="Cerrar menú" />
            <nav className="mobileMenuPanel" id="site-mobile-menu" aria-label="Navegación móvil">
                <div className="mobileMenuHeading"><div><span>LEMARE FC</span><strong>Menú principal</strong></div><button type="button" onClick={onClose} aria-label="Cerrar menú"><FiX /></button></div>
                <ul className="menuHamburguesaList">
                    {navLinks.map((link) => {
                        const isActive = link.to === '/' ? pathname === '/' : pathname.startsWith(link.to);
                        return (
                            <li key={link.to} className="menuHamburguesaItem">
                                <Link href={link.to} className={`menuHamburguesaLink ${isActive ? 'active' : ''}`} aria-current={isActive ? 'page' : undefined} onClick={onClose}>
                                    <span>{link.label}</span><FiArrowUpRight />
                                </Link>
                            </li>
                        );
                    })}
                </ul>
                <p className="mobileMenuFooter">Fútbol, compromiso y equipo.</p>
            </nav>
        </div>
    );
};
