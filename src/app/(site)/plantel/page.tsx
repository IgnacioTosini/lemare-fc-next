import { getPlayersAction } from "@/actions/playerActions";
import { PlayersPage } from "@/views/PlayersPage/PlayersPage";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Plantel",
  description: "Conocé a los jugadores y al cuerpo técnico de Lemare FC, sus posiciones, perfiles y estadísticas.",
  path: "/plantel",
  image: "/bannerOlas.webp",
});

export const revalidate = 300;

export default async function PlayersRoute() {
  const result = await getPlayersAction();

  return (
    <PlayersPage
      initialPlayers={result.success ? result.data : []}
      loadError={result.success ? null : result.error}
    />
  );
}
