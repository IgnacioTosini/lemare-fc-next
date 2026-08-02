import type { Metadata } from "next";
import { DEFAULT_DESCRIPTION, DEFAULT_SOCIAL_IMAGE, SITE_NAME, SITE_URL } from "@/lib/seo";
import { Providers } from "./providers";
import { Analytics } from "@vercel/analytics/next";
import "react-toastify/dist/ReactToastify.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  title: {
    default: `${SITE_NAME} | Sitio oficial`,
    template: `%s | ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["Lemare FC", "fútbol", "equipo de fútbol", "plantel", "partidos", "resultados"],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "sports",
  icons: {
    icon: [{ url: "/escudoDelLemareFC.png", type: "image/png", sizes: "1024x1024" }],
    shortcut: "/escudoDelLemareFC.png",
    apple: [{ url: "/escudoDelLemareFC.png", type: "image/png", sizes: "1024x1024" }],
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: SITE_NAME,
    title: `${SITE_NAME} | Sitio oficial`,
    description: DEFAULT_DESCRIPTION,
    images: [{ url: DEFAULT_SOCIAL_IMAGE, alt: `Plantel de ${SITE_NAME}` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} | Sitio oficial`,
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_SOCIAL_IMAGE],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <Providers>{children}</Providers>
        <Analytics />
      </body>
    </html>
  );
}
