-- AlterTable
ALTER TABLE "Provider" ADD COLUMN     "quotaMonth" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "RotationState" (
    "id" SERIAL NOT NULL,
    "serviceId" INTEGER NOT NULL,
    "nextIndex" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RotationState_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RotationState_serviceId_key" ON "RotationState"("serviceId");
