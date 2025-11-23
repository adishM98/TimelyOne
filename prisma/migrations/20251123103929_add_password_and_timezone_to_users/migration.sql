/*
  Warnings:

  - A unique constraint covering the columns `[user_id]` on the table `booking_links` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "booking_links_user_id_idx";

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "password" TEXT,
ADD COLUMN     "timezone" TEXT NOT NULL DEFAULT 'UTC';

-- CreateIndex
CREATE UNIQUE INDEX "booking_links_user_id_key" ON "booking_links"("user_id");
