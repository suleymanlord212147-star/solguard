import { NextRequest, NextResponse } from "next/server";
import { getSolanaTokenPricesBatch, getSolUsdPrice } from "@/lib/coingecko";
import { getWalletOnchainSnapshot, isValidSolanaAddress } from "@/lib/solana";

// Well-known Solana token metadata fallback so popular holdings display cleanly even without extra API calls
const KNOWN_TOKENS: Record<string, { symbol: string; name: string; fallbackUsd?: number }> = {
  EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: { symbol: "USDC", name: "USD Coin", fallbackUsd: 1 },
  Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: { symbol: "USDT", name: "Tether USD", fallbackUsd: 1 },
  JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: { symbol: "JUP", name: "Jupiter" },
  DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263: { symbol: "BONK", name: "Bonk" },
  EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm: { symbol: "WIF", name: "dogwifhat" },
  HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3: { symbol: "PYTH", name: "Pyth Network" },
  jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL: { symbol: "JTO", name: "Jito" },
  So11111111111111111111111111111111111111112: { symbol: "wSOL", name: "Wrapped SOL" },
};

export async function GET(req: NextRequest) {
  const address = req.nextUrl.searchParams.get("address")?.trim() || "";
  if (!address || !isValidSolanaAddress(address)) {
    return NextResponse.json(
      { error: "Please enter a valid Solana wallet address." },
      { status: 400 }
    );
  }

  try {
    const snapshot = await getWalletOnchainSnapshot(address);
    const mints = snapshot.holdings.map((h) => h.mint);

    const [solPriceUsd, tokenPrices] = await Promise.all([
      getSolUsdPrice(),
      getSolanaTokenPricesBatch(mints),
    ]);

    const solUsdValue = solPriceUsd ? snapshot.solBalance * solPriceUsd : null;

    const valuedHoldings = snapshot.holdings.map((h) => {
      const meta = KNOWN_TOKENS[h.mint];
      const priceUsd =
        tokenPrices[h.mint] ??
        (h.mint === "So11111111111111111111111111111111111111112" ? solPriceUsd : null) ??
        meta?.fallbackUsd ??
        null;
      const valueUsd = priceUsd !== null ? h.amount * priceUsd : null;
      const isDustOrUnpriced = priceUsd === null || (valueUsd !== null && valueUsd < 0.05);

      return {
        mint: h.mint,
        symbol: meta?.symbol ?? `${h.mint.slice(0, 4)}…${h.mint.slice(-4)}`,
        name: meta?.name ?? "Unverified SPL Token",
        program: h.program,
        amount: h.amount,
        priceUsd,
        valueUsd,
        status: priceUsd === null ? ("unpriced" as const) : isDustOrUnpriced ? ("dust" as const) : ("verified" as const),
      };
    });

    valuedHoldings.sort((a, b) => (b.valueUsd ?? -1) - (a.valueUsd ?? -1));

    const verifiedTokens = valuedHoldings.filter((t) => t.status === "verified");
    const flaggedTokens = valuedHoldings.filter((t) => t.status !== "verified");

    const tokensTotalUsd = verifiedTokens.reduce((sum, t) => sum + (t.valueUsd ?? 0), 0);
    const totalPortfolioUsd = (solUsdValue ?? 0) + tokensTotalUsd;

    return NextResponse.json({
      address: snapshot.address,
      solBalance: snapshot.solBalance,
      solPriceUsd,
      solUsdValue,
      totalPortfolioUsd,
      verifiedCount: verifiedTokens.length,
      flaggedCount: flaggedTokens.length,
      verifiedTokens: verifiedTokens.slice(0, 25),
      flaggedTokens: flaggedTokens.slice(0, 25),
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to inspect Solana wallet.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
