-- CreateEnum
CREATE TYPE "WaiterCallStatus" AS ENUM ('PENDING', 'ACKNOWLEDGED');

-- CreateTable
CREATE TABLE "WaiterCall" (
    "id" TEXT NOT NULL,
    "tableNumber" INTEGER NOT NULL,
    "sessionId" TEXT,
    "note" TEXT,
    "status" "WaiterCallStatus" NOT NULL DEFAULT 'PENDING',
    "acknowledgedAt" TIMESTAMP(3),
    "restaurantId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WaiterCall_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "WaiterCall_restaurantId_idx" ON "WaiterCall"("restaurantId");

-- CreateIndex
CREATE INDEX "WaiterCall_restaurantId_status_idx" ON "WaiterCall"("restaurantId", "status");

-- CreateIndex
CREATE INDEX "WaiterCall_restaurantId_status_createdAt_idx" ON "WaiterCall"("restaurantId", "status", "createdAt");

-- AddForeignKey
ALTER TABLE "WaiterCall" ADD CONSTRAINT "WaiterCall_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "Restaurant"("id") ON DELETE CASCADE ON UPDATE CASCADE;
