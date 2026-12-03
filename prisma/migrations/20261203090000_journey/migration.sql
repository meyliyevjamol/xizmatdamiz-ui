-- AlterTable
ALTER TABLE "Wedding" ADD COLUMN     "journeyDone" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "region" TEXT,
ADD COLUMN     "stage" TEXT NOT NULL DEFAULT 'toy';

