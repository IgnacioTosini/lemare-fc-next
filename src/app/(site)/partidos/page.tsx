import { getPublicMatchesAction } from '@/actions/matchActions';
import { createPageMetadata } from '@/lib/seo';
import { PartidosPage } from '@/views/PartidosPage/PartidosPage';

export const metadata = createPageMetadata({
    title: 'Partidos',
    description: 'Consultá el calendario, los próximos partidos y todos los resultados de Lemare FC.',
    path: '/partidos',
});

export const revalidate = 300;

export default async function MatchesRoute() {
    const result = await getPublicMatchesAction();

    return (
        <PartidosPage
            initialMatches={result.success ? result.data : []}
            loadError={result.success ? null : result.error}
            nowIso={new Date().toISOString()}
        />
    );
}
