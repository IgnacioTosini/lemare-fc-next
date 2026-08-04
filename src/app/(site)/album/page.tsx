import { getAlbumStickersAction } from "@/actions/albumActions";
import { createPageMetadata } from "@/lib/seo";
import { AlbumPage } from "@/views/AlbumPage/AlbumPage";

export const metadata = createPageMetadata({
  title: "Álbum",
  description: "Descubrí y explorá las figuritas oficiales de los jugadores de Lemare FC.",
  path: "/album",
  image: "/bannerOlas.webp",
});

export const revalidate = 300;

export default async function AlbumRoute() {
  const result = await getAlbumStickersAction();
  return <AlbumPage initialStickers={result.success ? result.data : []} loadError={result.success ? null : result.error} />;
}
