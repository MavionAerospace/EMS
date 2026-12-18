-- AlterTable
ALTER TABLE "Announcement" ADD COLUMN     "time" TEXT,
ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'notice';
