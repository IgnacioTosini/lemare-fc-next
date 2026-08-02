import { Patrocinadores } from "@/views/Patrocinadores";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata({
  title: "Patrocinadores",
  description: "Conocé a las marcas, empresas y organizaciones que acompañan y apoyan a Lemare FC.",
  path: "/patrocinadores",
});

export default function SponsorsRoute() {
  return <Patrocinadores />;
}
