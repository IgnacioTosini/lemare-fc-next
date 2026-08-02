import { getPlayersAction } from '@/actions/playerActions';
import { createPageMetadata } from '@/lib/seo';
import { Position } from '@/types/positions';
import { QuienesSomosPage } from '@/views/QuienesSomosPage/QuienesSomosPage';

export const metadata = createPageMetadata({
    title: 'Quiénes somos',
    description: 'Conocé la historia, la identidad y los valores que forman a Lemare FC dentro y fuera de la cancha.',
    path: '/quienes-somos',
});

export const revalidate = 300;

export default async function AboutRoute() {
    const result = await getPlayersAction();
    const staff = result.success
        ? result.data.filter((member) => member.active && member.position === Position.CUERPO_TECNICO)
        : [];

    return <QuienesSomosPage staff={staff} />;
}
