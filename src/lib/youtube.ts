import "server-only";

import type { Video } from "@/types";

const PLAYLIST_IDS = [
  "UUyNp64Xv0IjpLepZp5PtZ6g",
  "UUspkpETCmq6YeCh-2N0ZYOg",
] as const;

type PlaylistResponse = {
  items?: Array<{
    contentDetails?: { videoId?: string };
  }>;
  error?: { message?: string };
};

type VideoResponse = {
  items?: Array<{
    id: string;
    contentDetails: { duration: string };
    snippet: {
      channelTitle?: string;
      title: string;
      publishedAt: string;
      thumbnails?: Record<string, { url: string }>;
    };
  }>;
  error?: { message?: string };
};

export type YoutubeVideosResult = {
  videos: Video[];
  error: string | null;
};

const parseDuration = (duration: string) => {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;

  return (
    Number(match[1] ?? 0) * 3600 +
    Number(match[2] ?? 0) * 60 +
    Number(match[3] ?? 0)
  );
};

const formatDuration = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;

  return [
    hours > 0 ? String(hours) : null,
    String(minutes).padStart(hours > 0 ? 2 : 1, "0"),
    String(remainingSeconds).padStart(2, "0"),
  ]
    .filter((part) => part !== null)
    .join(":");
};

const getThumbnail = (thumbnails?: Record<string, { url: string }>) =>
  thumbnails?.maxres?.url ??
  thumbnails?.standard?.url ??
  thumbnails?.high?.url ??
  thumbnails?.medium?.url ??
  "";

async function fetchPlaylist(playlistId: string, apiKey: string): Promise<Video[]> {
  const playlistUrl = new URL(
    "https://youtube.googleapis.com/youtube/v3/playlistItems",
  );
  playlistUrl.searchParams.set("part", "contentDetails");
  playlistUrl.searchParams.set("playlistId", playlistId);
  playlistUrl.searchParams.set("maxResults", "50");
  playlistUrl.searchParams.set("key", apiKey);

  const playlistResponse = await fetch(playlistUrl, {
    next: { revalidate: 1800 },
  });
  const playlistData = (await playlistResponse.json()) as PlaylistResponse;

  if (!playlistResponse.ok) {
    throw new Error(playlistData.error?.message ?? "YouTube no respondió correctamente.");
  }

  const videoIds = (playlistData.items ?? [])
    .map((item) => item.contentDetails?.videoId)
    .filter((id): id is string => Boolean(id));

  if (videoIds.length === 0) return [];

  const videosUrl = new URL("https://youtube.googleapis.com/youtube/v3/videos");
  videosUrl.searchParams.set("part", "contentDetails,snippet");
  videosUrl.searchParams.set("id", videoIds.join(","));
  videosUrl.searchParams.set("key", apiKey);

  const videosResponse = await fetch(videosUrl, {
    next: { revalidate: 1800 },
  });
  const videosData = (await videosResponse.json()) as VideoResponse;

  if (!videosResponse.ok) {
    throw new Error(videosData.error?.message ?? "No se pudieron obtener los videos.");
  }

  return (videosData.items ?? [])
    .map((item) => {
      const durationInSeconds = parseDuration(item.contentDetails.duration);

      return {
        id: item.id,
        title: item.snippet.title,
        url:
          durationInSeconds <= 180
            ? `https://www.youtube.com/shorts/${item.id}`
            : `https://www.youtube.com/watch?v=${item.id}`,
        thumbnail: getThumbnail(item.snippet.thumbnails),
        date: item.snippet.publishedAt,
        creator: item.snippet.channelTitle ?? "Lemare FC",
        type: durationInSeconds <= 180 ? "Short" : "Video",
        duration: formatDuration(durationInSeconds),
        isShort: durationInSeconds <= 180,
      } satisfies Video;
    })
    .filter((video) => video.thumbnail);
}

export async function getYoutubeVideos(): Promise<YoutubeVideosResult> {
  const apiKey = process.env.YOUTUBE_API_KEY ?? process.env.VITE_YOUTUBE_API_KEY;

  if (!apiKey) {
    return {
      videos: [],
      error: "Falta configurar la clave de YouTube en el servidor.",
    };
  }

  try {
    const results = await Promise.all(
      PLAYLIST_IDS.map((playlistId) => fetchPlaylist(playlistId, apiKey)),
    );

    const uniqueVideos = Array.from(
      new Map(results.flat().map((video) => [video.id, video])).values(),
    )
      .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
      .slice(0, 100);

    return { videos: uniqueVideos, error: null };
  } catch (error) {
    console.error("YouTube integration error:", error);
    return {
      videos: [],
      error: "No pudimos cargar los videos en este momento.",
    };
  }
}
