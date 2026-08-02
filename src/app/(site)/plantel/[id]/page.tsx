import { getPlayerAction } from '@/actions/playerActions';
import { createPageMetadata } from '@/lib/seo';
import { PlayerPage } from '@/views/PlayerPage/[id]';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';

type PlayerRouteProps = {
    params: Promise<{ id: string }>;
};

const getCachedPlayer = cache(getPlayerAction);

export async function generateMetadata({ params }: PlayerRouteProps): Promise<Metadata> {
    const { id } = await params;
    const playerId = Number(id);

    if (!Number.isInteger(playerId) || playerId <= 0) {
        return { title: 'Integrante no encontrado', robots: { index: false, follow: false } };
    }

    const result = await getCachedPlayer(playerId);
    if (!result.success || !result.data || !result.data.active) {
        return { title: 'Integrante no encontrado', robots: { index: false, follow: false } };
    }

    const player = result.data;
    const role = player.position ? `${player.position} de Lemare FC` : 'Integrante de Lemare FC';
    const description = player.description?.trim() || `Conocé el perfil, la trayectoria y las estadísticas de ${player.name}, ${role.toLowerCase()}.`;

    return createPageMetadata({
        title: player.name,
        description,
        path: `/plantel/${player.id}`,
        image: player.images[0]?.url,
    });
}

export default async function PlayerRoute({ params }: PlayerRouteProps) {
    const { id } = await params;
    const playerId = Number(id);

    if (!Number.isInteger(playerId) || playerId <= 0) notFound();

    const result = await getCachedPlayer(playerId);
    if (!result.success || !result.data || !result.data.active) notFound();

    return <PlayerPage player={result.data} />;
}
