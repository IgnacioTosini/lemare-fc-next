-- CreateTable
CREATE TABLE "album_stickers" (
    "id" SERIAL NOT NULL,
    "title" TEXT,
    "edition" TEXT NOT NULL DEFAULT 'Temporada 2026',
    "image_url" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "format" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "player_id" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "album_stickers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "album_stickers_publicId_key" ON "album_stickers"("publicId");

-- CreateIndex
CREATE INDEX "album_stickers_player_id_idx" ON "album_stickers"("player_id");

-- CreateIndex
CREATE INDEX "album_stickers_active_sort_order_idx" ON "album_stickers"("active", "sort_order");

-- AddForeignKey
ALTER TABLE "album_stickers" ADD CONSTRAINT "album_stickers_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;
