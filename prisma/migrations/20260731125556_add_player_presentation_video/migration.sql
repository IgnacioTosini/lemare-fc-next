-- CreateTable
CREATE TABLE "player_videos" (
    "id" SERIAL NOT NULL,
    "video_url" TEXT NOT NULL,
    "poster_url" TEXT,
    "publicId" TEXT NOT NULL,
    "format" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "duration" DOUBLE PRECISION,
    "player_id" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "player_videos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "player_videos_publicId_key" ON "player_videos"("publicId");

-- CreateIndex
CREATE UNIQUE INDEX "player_videos_player_id_key" ON "player_videos"("player_id");

-- AddForeignKey
ALTER TABLE "player_videos" ADD CONSTRAINT "player_videos_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;
