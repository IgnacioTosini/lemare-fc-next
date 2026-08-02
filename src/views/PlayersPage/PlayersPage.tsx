"use client";

import { useRef } from 'react';
import { PlayerCard } from '../../components/PlayerCard/PlayerCard';
import { useGsapFadeInUp } from '../../hooks/useGsapFadeInUp';
import { useGsapFadeInUpArray } from '../../hooks/useGsapFadeInUpArray';
import { Player } from '../../types';
import { Position } from '../../types/positions';
import './_playersPage.scss';

const rosterPositions = [
    Position.ARQUERO,
    Position.DEFENSOR,
    Position.MEDIOCAMPISTA,
    Position.DELANTERO,
    Position.CUERPO_TECNICO,
] as const;

const positionLabels: Record<(typeof rosterPositions)[number], string> = {
    [Position.ARQUERO]: 'Arqueros',
    [Position.DEFENSOR]: 'Defensores',
    [Position.MEDIOCAMPISTA]: 'Mediocampistas',
    [Position.DELANTERO]: 'Delanteros',
    [Position.CUERPO_TECNICO]: 'Cuerpo técnico',
};

const positionIds: Record<(typeof rosterPositions)[number], string> = {
    [Position.ARQUERO]: 'arqueros',
    [Position.DEFENSOR]: 'defensores',
    [Position.MEDIOCAMPISTA]: 'mediocampistas',
    [Position.DELANTERO]: 'delanteros',
    [Position.CUERPO_TECNICO]: 'cuerpo-tecnico',
};

type PlayersPageProps = {
    initialPlayers: Player[];
    loadError: string | null;
};

export const PlayersPage = ({ initialPlayers, loadError }: PlayersPageProps) => {
    const originalPlayers = initialPlayers;
    const activeRoster = originalPlayers.filter(
        (player) => player.active && player.position !== Position.ADMIN,
    );

    const groupedPlayers = activeRoster.reduce<Partial<Record<Position, Player[]>>>((groups, player) => {
        if (!player.position || !rosterPositions.includes(player.position as (typeof rosterPositions)[number])) {
            return groups;
        }

        const currentGroup = groups[player.position] ?? [];
        groups[player.position] = [...currentGroup, player];
        return groups;
    }, {});

    const playerGroups = rosterPositions
        .map((position) => ({ position, players: groupedPlayers[position] ?? [] }))
        .filter(({ players }) => players.length > 0);

    const headerTitleRef = useRef<HTMLHeadingElement | null>(null);
    const headerDescRef = useRef<HTMLParagraphElement | null>(null);
    const positionHeadersRef = useRef<(HTMLElement | null)[]>([]);
    const playerListRef = useRef<HTMLElement | null>(null);

    useGsapFadeInUp(headerTitleRef, 0);
    useGsapFadeInUp(headerDescRef, 0.12);
    useGsapFadeInUp(playerListRef, 0.25);
    useGsapFadeInUpArray(positionHeadersRef, 0.2, 0.1);

    return (
        <section className="playersPage">
            <header className="playersPageHeader">
                <span className="playersEyebrow">Primer equipo</span>
                <div className="playersHeaderLayout">
                    <h1 ref={headerTitleRef}>El plantel de Lemare FC</h1>
                    <div className="playersHeaderIntro">
                        <p ref={headerDescRef}>
                            Conocé a quienes defienden nuestros colores, desde el arco hasta el último metro de la cancha.
                        </p>
                        <div className="rosterTotal" aria-label={`${activeRoster.length} integrantes activos`}>
                            <strong>{activeRoster.length}</strong>
                            <span>integrantes activos</span>
                        </div>
                    </div>
                </div>
            </header>

            {playerGroups.length > 0 ? (
                <section className="playerList" ref={playerListRef}>
                    {playerGroups.map(({ position, players }, index) => (
                        <article key={position} id={positionIds[position]} className="playerGroup">
                            <header
                                className="positionHeader"
                                ref={(element) => {
                                    positionHeadersRef.current[index] = element;
                                }}
                            >
                                <span className="positionIndex">{String(index + 1).padStart(2, '0')}</span>
                                <h2>{positionLabels[position]}</h2>
                                <span className="positionCount">
                                    {players.length} {players.length === 1 ? 'integrante' : 'integrantes'}
                                </span>
                            </header>
                            <div className="playerCards">
                                {players.map((player, playerIndex) => (
                                    <PlayerCard key={player.id} player={player} priority={index === 0 && playerIndex === 0} />
                                ))}
                            </div>
                        </article>
                    ))}
                </section>
            ) : (
                <section className="emptyRoster">
                    <span>Plantel</span>
                    <h2>{loadError ? 'No pudimos cargar el equipo' : 'Estamos actualizando el equipo'}</h2>
                    <p>{loadError ? 'Intentá nuevamente en unos minutos.' : 'Muy pronto vas a poder conocer a todos los integrantes de Lemare FC.'}</p>
                </section>
            )}
        </section>
    );
};
