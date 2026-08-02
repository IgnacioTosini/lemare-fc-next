import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Administración",
  description: "Panel privado de administración de Lemare FC.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <main className="adminRouteLayout">{children}</main>;
}
