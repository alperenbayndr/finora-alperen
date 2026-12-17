CREATE TABLE "RecurringEntry" (
  "id" TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "kind" TEXT NOT NULL,
  "amount" DECIMAL(18,2) NOT NULL,
  "categoryId" TEXT NOT NULL REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "note" TEXT NOT NULL,
  "day" INTEGER NOT NULL CHECK ("day" BETWEEN 1 AND 31),
  "nextDate" DATE NOT NULL
);
CREATE INDEX "RecurringEntry_userId_nextDate_idx" ON "RecurringEntry"("userId", "nextDate");
ALTER TABLE "RecurringEntry" ENABLE ROW LEVEL SECURITY;
