"use client";

import Link from 'next/link';
import { useRef } from 'react';
import { usePathname } from 'next/navigation';
import { navLinks } from '../../types/navLinks';
import { useNavbarAnimations } from './Navbar.animations';
import './_navbar.scss';

export const Navbar = () => {
    const navbarRef = useRef<HTMLElement | null>(null);
    const pathname = usePathname();
    useNavbarAnimations(navbarRef, pathname);

    return (
        <nav className="navbar" aria-label="Navegación principal" ref={navbarRef}>
            <ul className="navbarNav">
                {navLinks.map((link) => {
                    const isActive = link.to === '/' ? pathname === '/' : pathname.startsWith(link.to);
                    return (
                        <li className="navItem" key={link.to}>
                            <Link className={`navLink ${isActive ? 'active' : ''}`} aria-current={isActive ? 'page' : undefined} href={link.to}>
                                {link.label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
};
