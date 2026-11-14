-- DropIndex
DROP INDEX "Product_featured_sortOrder_idx";

-- DropIndex
DROP INDEX "Product_sortOrder_idx";

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "active" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "Product_active_sortOrder_idx" ON "Product"("active", "sortOrder");

-- CreateIndex
CREATE INDEX "Product_active_featured_sortOrder_idx" ON "Product"("active", "featured", "sortOrder");

-- CreateIndex
CREATE INDEX "Product_active_basePrice_idx" ON "Product"("active", "basePrice");
