import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 300;

const publicRoutes = [
  { path: "/", priority: 1, changeFrequency: "weekly" as const },
  { path: "/partidos", priority: 0.9, changeFrequency: "daily" as const },
  { path: "/plantel", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/quienes-somos", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/multimedia", priority: 0.8, changeFrequency: "daily" as const },
  { path: "/album", priority: 0.8, changeFrequency: "weekly" as const },
  { path: "/patrocinadores", priority: 0.6, changeFrequency: "monthly" as const },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = publicRoutes.map((route) => ({
    url: new URL(route.path, SITE_URL).toString(),
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const players = await prisma.player.findMany({
    where: { active: true },
    select: { id: true, updatedAt: true },
  });
  const playerEntries: MetadataRoute.Sitemap = players
    .map((player) => ({
      url: new URL(`/plantel/${player.id}`, SITE_URL).toString(),
      lastModified: new Date(player.updatedAt),
      changeFrequency: "weekly",
      priority: 0.7,
    }));

  return [...staticEntries, ...playerEntries];
}
