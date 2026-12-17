import "dotenv/config";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const crypto = [
  ["BTC", "Bitcoin", "bitcoin"],
  ["ETH", "Ethereum", "ethereum"],
  ["SOL", "Solana", "solana"],
  ["XRP", "XRP", "ripple"],
  ["BNB", "BNB", "binancecoin"],
  ["DOGE", "Dogecoin", "dogecoin"],
  ["ADA", "Cardano", "cardano"],
  ["AVAX", "Avalanche", "avalanche-2"],
];
const fx = [
  ["USD", "US Dollar", "ABD Doları"],
  ["EUR", "Euro", "Avro"],
  ["GBP", "Pound Sterling", "İngiliz Sterlini"],
  ["CHF", "Swiss Franc", "İsviçre Frangı"],
  ["JPY", "Japanese Yen", "Japon Yeni"],
  ["XAU", "Gold / oz", "Altın / ons"],
  ["XAG", "Silver / oz", "Gümüş / ons"],
  ["GAU", "Gold / g", "Gram altın"],
];
try {
  for (const [symbol, en, trOrId] of [...crypto, ...fx]) {
    const isCrypto = crypto.some((row) => row[0] === symbol);
    await db.asset.upsert({
      where: { symbol },
      update: {},
      create: {
        symbol,
        en,
        tr: isCrypto ? en : trOrId,
        kind: isCrypto
          ? "crypto"
          : ["XAU", "XAG", "GAU"].includes(symbol)
            ? "metal"
            : "fx",
        providerId: isCrypto ? trOrId : symbol === "GAU" ? "XAU" : symbol,
      },
    });
  }
  for (const [id, en, tr] of [
    ["salary", "Salary", "Maaş"],
    ["food", "Food & coffee", "Yemek ve kahve"],
    ["housing", "Housing", "Konut"],
    ["transport", "Transport", "Ulaşım"],
    ["leisure", "Leisure", "Eğlence"],
    ["other", "Other", "Diğer"],
  ]) {
    await db.category.upsert({
      where: { id },
      update: {},
      create: { id, en, tr },
    });
  }
} finally {
  await db.$disconnect();
}
