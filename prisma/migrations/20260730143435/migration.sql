-- CreateEnum
CREATE TYPE "social_media_type" AS ENUM ('Instagram', 'Facebook', 'Twitter', 'YouTube', 'TikTok', 'LinkedIn');

-- CreateEnum
CREATE TYPE "match_location" AS ENUM ('HOME', 'AWAY', 'NEUTRAL');

-- CreateEnum
CREATE TYPE "match_status" AS ENUM ('SCHEDULED', 'PLAYED', 'CANCELLED');

-- CreateTable
CREATE TABLE "players" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "number" INTEGER,
    "birthDate" DATE,
    "country" TEXT,
    "height" DOUBLE PRECISION,
    "position" TEXT,
    "description" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "players_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_images" (
    "id" SERIAL NOT NULL,
    "image_url" TEXT NOT NULL,
    "publicId" TEXT NOT NULL,
    "format" TEXT,
    "width" INTEGER,
    "height" INTEGER,
    "player_id" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "player_images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "social_media" (
    "id" SERIAL NOT NULL,
    "type_of_social_media" "social_media_type" NOT NULL,
    "url" TEXT NOT NULL,
    "player_id" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "social_media_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "matches" (
    "id" SERIAL NOT NULL,
    "opponent_name" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "location" "match_location" NOT NULL,
    "status" "match_status" NOT NULL DEFAULT 'SCHEDULED',
    "goals_for" INTEGER,
    "goals_against" INTEGER,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "player_match_stats" (
    "id" SERIAL NOT NULL,
    "player_id" INTEGER NOT NULL,
    "match_id" INTEGER NOT NULL,
    "goals" INTEGER NOT NULL DEFAULT 0,
    "assists" INTEGER NOT NULL DEFAULT 0,
    "yellow_cards" INTEGER NOT NULL DEFAULT 0,
    "red_cards" INTEGER NOT NULL DEFAULT 0,
    "minutes_played" INTEGER,
    "started" BOOLEAN NOT NULL DEFAULT false,
    "played" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "player_match_stats_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "players_name_key" ON "players"("name");

-- CreateIndex
CREATE INDEX "players_position_idx" ON "players"("position");

-- CreateIndex
CREATE INDEX "players_active_idx" ON "players"("active");

-- CreateIndex
CREATE UNIQUE INDEX "player_images_publicId_key" ON "player_images"("publicId");

-- CreateIndex
CREATE INDEX "player_images_player_id_idx" ON "player_images"("player_id");

-- CreateIndex
CREATE INDEX "social_media_type_of_social_media_idx" ON "social_media"("type_of_social_media");

-- CreateIndex
CREATE UNIQUE INDEX "social_media_player_id_type_of_social_media_key" ON "social_media"("player_id", "type_of_social_media");

-- CreateIndex
CREATE INDEX "matches_date_idx" ON "matches"("date");

-- CreateIndex
CREATE INDEX "matches_status_idx" ON "matches"("status");

-- CreateIndex
CREATE INDEX "player_match_stats_player_id_idx" ON "player_match_stats"("player_id");

-- CreateIndex
CREATE INDEX "player_match_stats_match_id_idx" ON "player_match_stats"("match_id");

-- CreateIndex
CREATE UNIQUE INDEX "player_match_stats_player_id_match_id_key" ON "player_match_stats"("player_id", "match_id");

-- AddForeignKey
ALTER TABLE "player_images" ADD CONSTRAINT "player_images_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "social_media" ADD CONSTRAINT "social_media_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_match_stats" ADD CONSTRAINT "player_match_stats_player_id_fkey" FOREIGN KEY ("player_id") REFERENCES "players"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "player_match_stats" ADD CONSTRAINT "player_match_stats_match_id_fkey" FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
