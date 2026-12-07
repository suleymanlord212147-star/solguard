import { NextRequest, NextResponse } from "next/server";
import { getCoinMarketChart } from "@/lib/coingecko";

const ALLOWED_COINS: Record<string, { id: string; symbol: string; name: string }> = {
  solana: { id: "solana", symbol: "SOL", name: "Solana" },
  "jupiter-exchange-solana": { id: "jupiter-exchange-solana", symbol: "JUP", name: "Jupiter" },
  bonk: { id: "bonk", symbol: "BONK", name: "Bonk" },
  "pyth-network": { id: "pyth-network", symbol: "PYTH", name: "Pyth Network" },
  bitcoin: { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
};

export async function GET(req: NextRequest) {
  const coinId = req.nextUrl.searchParams.get("coinId")?.trim() || "solana";
  const amount = Number(req.nextUrl.searchParams.get("amount") || "25");
  const days = Number(req.nextUrl.searchParams.get("days") || "90");
  const intervalDays = Number(req.nextUrl.searchParams.get("intervalDays") || "7");

  const coin = ALLOWED_COINS[coinId];
  if (!coin) {
    return NextResponse.json({ error: "Unsupported coin selection." }, { status: 400 });
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000) {
    return NextResponse.json({ error: "Amount must be between $1 and $10,000." }, { status: 400 });
  }
  if (![30, 90, 180, 365].includes(days)) {
    return NextResponse.json({ error: "Days must be 30, 90, 180, or 365." }, { status: 400 });
  }
  if (![1, 7, 14, 30].includes(intervalDays)) {
    return NextResponse.json({ error: "Interval must be 1, 7, 14, or 30 days." }, { status: 400 });
  }

  try {
    const prices = await getCoinMarketChart(coin.id, days);
    if (prices.length < 2) {
      return NextResponse.json({ error: "Insufficient historical price data." }, { status: 502 });
    }

    const intervalMs = intervalDays * 24 * 60 * 60 * 1000;
    let nextBuyAt = prices[0][0];
    let totalInvested = 0;
    let totalUnits = 0;

    const points: Array<{
      date: string;
      price: number;
      invested: number;
      portfolioValue: number;
    }> = [];

    for (const [ts, price] of prices) {
      if (price <= 0) continue;
      if (ts >= nextBuyAt) {
        totalInvested += amount;
        totalUnits += amount / price;
        nextBuyAt = ts + intervalMs;
        points.push({
          date: new Date(ts).toISOString().slice(0, 10),
          price,
          invested: Number(totalInvested.toFixed(2)),
          portfolioValue: Number((totalUnits * price).toFixed(2)),
        });
      }
    }

    const latestPrice = prices[prices.length - 1][1];
    const currentValue = totalUnits * latestPrice;
    const avgBuyPrice = totalUnits > 0 ? totalInvested / totalUnits : 0;
    const profitUsd = currentValue - totalInvested;
    const roiPercent = totalInvested > 0 ? (profitUsd / totalInvested) * 100 : 0;

    return NextResponse.json({
      coin,
      days,
      intervalDays,
      amountPerBuy: amount,
      buysCount: points.length,
      totalInvested: Number(totalInvested.toFixed(2)),
      totalUnits: Number(totalUnits.toFixed(6)),
      avgBuyPrice: Number(avgBuyPrice.toFixed(4)),
      latestPrice: Number(latestPrice.toFixed(4)),
      currentValue: Number(currentValue.toFixed(2)),
      profitUsd: Number(profitUsd.toFixed(2)),
      roiPercent: Number(roiPercent.toFixed(2)),
      points,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to run DCA simulation.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
