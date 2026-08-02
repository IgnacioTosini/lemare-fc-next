"use client";

import { useRef } from "react";
import Image from 'next/image';
import Link from 'next/link';
import { FiArrowRight, FiArrowUpRight, FiCalendar, FiUsers } from 'react-icons/fi';
import { Player } from '../../types';
import { useQuienesSomosPageAnimations } from './QuienesSomosPage.animations';
import './_quienesSomosPage.scss';

type QuienesSomosPageProps = {
  staff: Player[];
};

const values = [
  {
    number: '01',
    title: 'Competencia',
    description: 'Entramos a cada partido con la intención de competir en serio, mejorar y representar nuestros colores de la mejor manera.',
  },
  {
    number: '02',
    title: 'Equipo',
    description: 'La amistad fue el punto de partida y sigue siendo la base para confiar, exigirnos y disfrutar juntos dentro y fuera de la cancha.',
  },
  {
    number: '03',
    title: 'Identidad',
    description: 'Construimos una forma propia de jugar, vestir y comunicar al club. Cada detalle ayuda a contar quiénes somos.',
  },
];

export const QuienesSomosPage = ({ staff }: QuienesSomosPageProps) => {
  const pageRef = useRef<HTMLElement | null>(null);
  useQuienesSomosPageAnimations(pageRef);

  return (
    <section className="aboutPage" ref={pageRef}>
      <header className="aboutHero" aria-labelledby="about-title">
        <Image
          className="aboutHeroImage"
          src="/lemare-team-hero.webp"
          alt="Integrantes de Lemare FC caminando hacia la cancha"
          fill
          priority
          sizes="100vw"
        />
        <div className="aboutHeroShade" />
        <div className="aboutHeroContent">
          <span>Desde 2025</span>
          <h1 id="about-title">Lemare FC</h1>
          <p>Un equipo de amigos que eligió competir, crecer y construir algo propio partido a partido.</p>
        </div>
      </header>

      <section className="aboutOrigin" aria-labelledby="origin-title">
        <header>
          <span>Nuestro origen</span>
          <h2 id="origin-title">Nacimos para jugar</h2>
        </header>
        <div className="aboutOriginCopy">
          <p className="aboutOriginLead">Lemare FC empezó en 2025 con una idea sencilla: reunir un equipo, entrar a la cancha y tomarse cada partido en serio sin perder la amistad que lo hizo posible.</p>
          <div>
            <p>No nacimos de una gran estructura ni de una historia inventada. Somos un proyecto joven que se construye con presencia, compromiso y ganas de mejorar cada vez que jugamos.</p>
            <p>Nuestro calendario está hecho de partidos, no de torneos. Cada encuentro es una oportunidad independiente para competir, probar al equipo y seguir definiendo nuestra identidad.</p>
          </div>
        </div>
      </section>

      <section className="aboutIdentity" aria-labelledby="identity-title">
        <div className="aboutShield">
          <Image src="/escudoDelLemareFC.webp" alt="Escudo de Lemare FC" width={420} height={420} sizes="(max-width: 700px) 55vw, 320px" />
        </div>
        <div className="aboutIdentityCopy">
          <span>El club</span>
          <h2 id="identity-title">Una identidad en movimiento</h2>
          <p>El escudo, los colores bordó y crema, la indumentaria y la forma de presentar al plantel son parte de un mismo proceso: hacer que Lemare se reconozca antes, durante y después de cada partido.</p>
          <dl className="aboutFacts">
            <div><dt>Inicio</dt><dd>2025</dd></div>
            <div><dt>Formato</dt><dd>Partidos</dd></div>
            <div><dt>Motor</dt><dd>El equipo</dd></div>
          </dl>
        </div>
      </section>

      <section className="aboutValues" aria-labelledby="values-title">
        <header>
          <div><span>Lo que nos mueve</span><h2 id="values-title">Nuestra forma de hacer club</h2></div>
          <p>Tres ideas que ordenan lo que hacemos y cómo queremos crecer.</p>
        </header>
        <div className="aboutValuesGrid">
          {values.map((value) => (
            <article key={value.number}>
              <span>{value.number}</span>
              <h3>{value.title}</h3>
              <p>{value.description}</p>
            </article>
          ))}
        </div>
      </section>

      {staff.length > 0 && (
        <section className="aboutStaff" aria-labelledby="staff-title">
          <header>
            <div><span>Detrás del equipo</span><h2 id="staff-title">Cuerpo técnico</h2></div>
            <p>Quienes preparan, ordenan y acompañan al plantel en cada encuentro.</p>
          </header>
          <div className="aboutStaffGrid">
            {staff.map((member) => {
              const image = member.images[0]?.url || '/siluetaJugador.jpg';
              return (
                <Link href={`/plantel/${member.id}`} key={member.id} className="staffCard" aria-label={`Ver perfil de ${member.name}`}>
                  <div className="staffCardImage">
                    <Image src={image} alt={member.name} fill quality={84} sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 30vw" />
                  </div>
                  <div className="staffCardInfo">
                    <div><span>{member.position}</span><h3>{member.name}</h3></div>
                    <FiArrowUpRight aria-hidden="true" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="aboutNext" aria-labelledby="about-next-title">
        <div>
          <span>Seguinos en la cancha</span>
          <h2 id="about-next-title">La historia continúa en el próximo partido</h2>
        </div>
        <nav aria-label="Explorar Lemare FC">
          <Link href="/plantel"><FiUsers /><span>Conocer el plantel</span><FiArrowRight /></Link>
          <Link href="/partidos"><FiCalendar /><span>Ver partidos</span><FiArrowRight /></Link>
        </nav>
      </section>
    </section>
  );
};
