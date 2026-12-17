import "dotenv/config";
import { db } from "./src/models/db";
const email = process.argv[2]?.trim().toLowerCase();
if (!email) throw Error("Usage: npm run admin -- email@example.com");
try {
  await db.user.update({
    where: { email },
    data: { role: "admin", version: { increment: 1 } },
  });
  console.log("Administrator role granted. Sign in again.");
} finally {
  await db.$disconnect();
}
