-- CreateEnum
CREATE TYPE "Side" AS ENUM ('KUYOV', 'KELIN');

-- CreateEnum
CREATE TYPE "MemberRole" AS ENUM ('OWNER', 'ADMIN', 'MEMBER', 'VIEWER');

-- CreateEnum
CREATE TYPE "Visibility" AS ENUM ('PRIVATE', 'SIDE', 'SHARED');

-- CreateEnum
CREATE TYPE "ShareLevel" AS ENUM ('HIDDEN', 'SUMMARY', 'FULL');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('TODO', 'DONE');

-- AlterTable
ALTER TABLE "ExpenseItem" ADD COLUMN     "createdById" TEXT,
ADD COLUMN     "vendorId" TEXT,
ADD COLUMN     "visibility" "Visibility" NOT NULL DEFAULT 'SIDE';

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "isAdmin" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "Wedding" ADD COLUMN     "budgetKelin" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN     "budgetKuyov" BIGINT NOT NULL DEFAULT 0,
ADD COLUMN     "shareExpKelin" "ShareLevel" NOT NULL DEFAULT 'HIDDEN',
ADD COLUMN     "shareExpKuyov" "ShareLevel" NOT NULL DEFAULT 'HIDDEN',
ADD COLUMN     "shareTasksKelin" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "shareTasksKuyov" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "WeddingMember" (
    "id" TEXT NOT NULL,
    "weddingId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "side" "Side" NOT NULL,
    "role" "MemberRole" NOT NULL DEFAULT 'MEMBER',
    "relation" TEXT,
    "isCouple" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeddingMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeddingInvite" (
    "id" TEXT NOT NULL,
    "weddingId" TEXT NOT NULL,
    "side" "Side" NOT NULL,
    "role" "MemberRole" NOT NULL DEFAULT 'MEMBER',
    "relation" TEXT,
    "isCouple" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT NOT NULL,
    "uses" INTEGER NOT NULL DEFAULT 0,
    "maxUses" INTEGER NOT NULL DEFAULT 1,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WeddingInvite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Task" (
    "id" TEXT NOT NULL,
    "weddingId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "note" TEXT,
    "dueDate" DATE,
    "dueTime" TEXT,
    "side" "Payer" NOT NULL DEFAULT 'UMUMIY',
    "visibility" "Visibility" NOT NULL DEFAULT 'SIDE',
    "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
    "assigneeId" TEXT,
    "createdById" TEXT NOT NULL,
    "doneAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Vendor" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "district" TEXT,
    "address" TEXT,
    "lat" DOUBLE PRECISION,
    "lng" DOUBLE PRECISION,
    "phone" TEXT,
    "telegram" TEXT,
    "instagram" TEXT,
    "description" TEXT NOT NULL DEFAULT '',
    "priceFrom" BIGINT NOT NULL DEFAULT 0,
    "priceUnit" TEXT NOT NULL DEFAULT 'FIXED',
    "capacityMin" INTEGER,
    "capacityMax" INTEGER,
    "rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "reviews" INTEGER NOT NULL DEFAULT 0,
    "coverImage" TEXT,
    "images" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "isDemo" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Vendor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VendorPackage" (
    "id" TEXT NOT NULL,
    "vendorId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" BIGINT NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'FIXED',
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "VendorPackage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VendorBusyDate" (
    "vendorId" TEXT NOT NULL,
    "date" DATE NOT NULL,

    CONSTRAINT "VendorBusyDate_pkey" PRIMARY KEY ("vendorId","date")
);

-- CreateIndex
CREATE INDEX "WeddingMember_userId_idx" ON "WeddingMember"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "WeddingMember_weddingId_userId_key" ON "WeddingMember"("weddingId", "userId");

-- CreateIndex
CREATE INDEX "WeddingInvite_weddingId_idx" ON "WeddingInvite"("weddingId");

-- CreateIndex
CREATE INDEX "Task_weddingId_idx" ON "Task"("weddingId");

-- CreateIndex
CREATE UNIQUE INDEX "Vendor_slug_key" ON "Vendor"("slug");

-- CreateIndex
CREATE INDEX "Vendor_category_region_idx" ON "Vendor"("category", "region");

-- CreateIndex
CREATE INDEX "VendorPackage_vendorId_idx" ON "VendorPackage"("vendorId");

-- AddForeignKey
ALTER TABLE "WeddingMember" ADD CONSTRAINT "WeddingMember_weddingId_fkey" FOREIGN KEY ("weddingId") REFERENCES "Wedding"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeddingMember" ADD CONSTRAINT "WeddingMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeddingInvite" ADD CONSTRAINT "WeddingInvite_weddingId_fkey" FOREIGN KEY ("weddingId") REFERENCES "Wedding"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_weddingId_fkey" FOREIGN KEY ("weddingId") REFERENCES "Wedding"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Task" ADD CONSTRAINT "Task_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VendorPackage" ADD CONSTRAINT "VendorPackage_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VendorBusyDate" ADD CONSTRAINT "VendorBusyDate_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExpenseItem" ADD CONSTRAINT "ExpenseItem_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "Vendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- Data: existing weddings → owner becomes OWNER member on kuyov side; budgets & visibility backfill
INSERT INTO "WeddingMember" ("id", "weddingId", "userId", "side", "role", "relation", "isCouple")
SELECT 'm_' || w."id", w."id", w."ownerId", 'KUYOV', 'OWNER', NULL, false FROM "Wedding" w
ON CONFLICT DO NOTHING;
UPDATE "Wedding" SET "budgetKuyov" = "budget" WHERE "budgetKuyov" = 0;
UPDATE "ExpenseItem" SET "visibility" = 'SHARED' WHERE "payer" = 'UMUMIY';
