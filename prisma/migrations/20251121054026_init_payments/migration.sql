-- CreateEnum
CREATE TYPE "status_enum" AS ENUM ('pending', 'processed', 'error');

-- CreateEnum
CREATE TYPE "currency_enum" AS ENUM ('BRL', 'USD', 'EUR');

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "amount" DECIMAL(20,4) NOT NULL,
    "currency" "currency_enum" NOT NULL DEFAULT 'BRL',
    "method" VARCHAR(30) NOT NULL,
    "product_id" UUID NOT NULL,
    "txt_id" UUID,
    "status" "status_enum" NOT NULL DEFAULT 'pending',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "payments_method_idx" ON "payments"("method");

-- CreateIndex
CREATE INDEX "payments_status_idx" ON "payments"("status");

-- CreateIndex
CREATE INDEX "payments_product_id_idx" ON "payments"("product_id");

-- CreateIndex
CREATE INDEX "payments_txt_id_idx" ON "payments"("txt_id");
