import { NextResponse } from "next/server";
import { fetchGeckoTerminal, getSolUsdPrice } from "@/lib/coingecko";

interface TrendingPoolsResponse {
  data?: Array<{
    attributes?: {
      name?: string;
      reserve_in_usd?: string;
      price_change_percentage?: { h24?: string };
    };
    relationships?: {
      base_token?: { data?: { id?: string } };
      dex?: { data?: { id?: string } };
    };
  }>;
  included?: Array<{
    id?: string;
    type?: string;
    attributes?: {
      address?: string;
      name?: string;
      symbol?: string;
      image_url?: string;
    };
  }>;
}

export async function GET() {
  try {
    const [res, solPriceUsd] = await Promise.all([
      fetchGeckoTerminal<TrendingPoolsResponse>(
        "/networks/solana/trending_pools?include=base_token&page=1",
        120_000
      ),
      getSolUsdPrice(),
    ]);

    const tokenMap = new Map<
      string,
      { address: string; symbol: string; name: string; imageUrl: string | null }
    >();

    for (const item of res.included || []) {
      if (item.id && item.attributes?.address) {
        tokenMap.set(item.id, {
          address: item.attributes.address,
          symbol: item.attributes.symbol || "???",
          name: item.attributes.name || "Token",
          imageUrl:
            item.attributes.image_url && !item.attributes.image_url.includes("missing.png")
              ? item.attributes.image_url
              : null,
        });
      }
    }

    const seenMints = new Set<string>();
    const trending: Array<{
      mint: string;
      symbol: string;
      name: string;
      dex: string;
      change24h: number | null;
      reserveUsd: number | null;
    }> = [];

    for (const pool of res.data || []) {
      const baseId = pool.relationships?.base_token?.data?.id;
      if (!baseId) continue;
      const token = tokenMap.get(baseId);
      if (!token || seenMints.has(token.address)) continue;
      seenMints.add(token.address);

      const change = Number(pool.attributes?.price_change_percentage?.h24);
      const reserve = Number(pool.attributes?.reserve_in_usd);
      trending.push({
        mint: token.address,
        symbol: token.symbol,
        name: token.name,
        dex: pool.relationships?.dex?.data?.id || "solana",
        change24h: Number.isFinite(change) ? change : null,
        reserveUsd: Number.isFinite(reserve) ? reserve : null,
      });

      if (trending.length >= 6) break;
    }

    return NextResponse.json({ trending, solPriceUsd });
  } catch {
    return NextResponse.json({ trending: [], solPriceUsd: null });
  }
}
