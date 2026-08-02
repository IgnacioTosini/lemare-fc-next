UPDATE "player_videos"
SET
  "video_url" = replace(
    "video_url",
    '/video/upload/c_fill,g_auto,',
    '/video/upload/g_auto/c_fill,'
  ),
  "poster_url" = replace(
    "poster_url",
    '/video/upload/c_fill,g_auto,',
    '/video/upload/g_auto/c_fill,'
  )
WHERE
  "video_url" LIKE '%/video/upload/c_fill,g_auto,%'
  OR "poster_url" LIKE '%/video/upload/c_fill,g_auto,%';
