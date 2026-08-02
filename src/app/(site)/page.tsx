
import { HomePage } from "@/views/HomePage/HomePage";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Lemare FC | Sitio oficial",
  description: "Toda la actualidad de Lemare FC: plantel, próximos partidos, resultados, indumentaria y contenido del equipo.",
  path: "/",
  absoluteTitle: true,
});

export const revalidate = 300;

export default function Home() {
  return <HomePage />;
}
