/*
  Warnings:

  - You are about to drop the column `summary` on the `notes` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "notes" DROP COLUMN "summary",
ADD COLUMN     "notes_text" TEXT;
