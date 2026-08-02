import { MultimediaPage } from "@/views/MultimediaPage/MultimediaPage";
import { getYoutubeVideos } from "@/lib/youtube";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Multimedia",
  description: "Mirá los videos, reacciones, entrevistas y Shorts relacionados con Lemare FC.",
  path: "/multimedia",
  image: "/lemare-multimedia.webp",
});

export const revalidate = 1800;

export default async function MultimediaRoute() {
  const result = await getYoutubeVideos();

  return <MultimediaPage videos={result.videos} error={result.error} />;
}
