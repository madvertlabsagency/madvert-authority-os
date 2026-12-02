-- AlterTable
ALTER TABLE "review_requests" ADD COLUMN     "tokenEnc" TEXT;

-- AlterTable
ALTER TABLE "segments" ALTER COLUMN "filters" SET DEFAULT '{}';
