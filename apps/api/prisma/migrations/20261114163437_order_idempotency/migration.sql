-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "idempotencyKey" TEXT,
ADD COLUMN     "requestHash" TEXT;

-- AlterTable
ALTER TABLE "OrderItem" ADD COLUMN     "imageUrl" TEXT;

-- AlterTable
ALTER TABLE "StoreSettings" ADD COLUMN     "localPhonePattern" TEXT NOT NULL DEFAULT '^(?:\+212|00212|0)[5-7]\d{8}$';

-- CreateIndex
CREATE UNIQUE INDEX "Order_idempotencyKey_key" ON "Order"("idempotencyKey");

