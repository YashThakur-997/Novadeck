-- CreateEnum
CREATE TYPE "OrderType" AS ENUM ('DINE_IN', 'PARCEL', 'DELIVERY');

-- AlterTable
ALTER TABLE "TableSession" ADD COLUMN     "orderType" "OrderType" NOT NULL DEFAULT 'DINE_IN';
