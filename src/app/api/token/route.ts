import { NextRequest, NextResponse } from "next/server";
import { getCoinSparkline7d, getSolanaTokenOnchainMarket } from "@/lib/coingecko";
import { evaluateTokenSafety } from "@/lib/scoring";
import { getOnchainMintSecurity, isValidSolanaAddress } from "@/lib/solana";

export async function GET(req: NextRequest) {
  const mint = req.nextUrl.searchParams.get("mint")?.trim() || "";
  if (!mint || !isValidSolanaAddress(mint)) {
    return NextResponse.json(
      { error: "Please enter a valid Solana token mint address." },
      { status: 400 }
    );
  }

  try {
    const [onchain, market] = await Promise.all([
      getOnchainMintSecurity(mint),
      getSolanaTokenOnchainMarket(mint),
    ]);

    const sparkline7d = market?.coingeckoCoinId
      ? await getCoinSparkline7d(market.coingeckoCoinId)
      : [];

    const safety = evaluateTokenSafety(onchain, market);

    return NextResponse.json({
      mint,
      onchain,
      market,
      sparkline7d,
      safety,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to inspect Solana token.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
