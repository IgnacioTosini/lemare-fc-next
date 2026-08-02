import { Footer } from "@/components/Footer/Footer";
import { Header } from "@/components/Header/Header";
import { PublicSiteDataSync } from "@/components/PublicSiteDataSync";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "SportsOrganization",
  name: SITE_NAME,
  url: SITE_URL.toString(),
  logo: new URL("/escudoDelLemareFC.png", SITE_URL).toString(),
  sport: "Football",
  sameAs: [
    "https://www.instagram.com/lemarefc/",
    "https://www.tiktok.com/@lucaysanti_",
    "https://www.youtube.com/@santiagotosini",
    "https://www.youtube.com/@lucaanivio",
  ],
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <PublicSiteDataSync />
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}
