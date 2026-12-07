import { getCached, setCached } from "./cache";

const PUBLIC_CG_BASE = "https://api.coingecko.com/api/v3";
const PRO_CG_BASE = "https://pro-api.coingecko.com/api/v3";
const GECKOTERMINAL_BASE = "https://api.geckoterminal.com/api/v2";

function getCoinGeckoConfig(): {
  baseUrl: string;
  headers: Record<string, string>;
  mode: "public" | "analyst" | "demo";
} {
  const key = process.env.COINGECKO_API_KEY?.trim() || "";
  const type = (process.env.COINGECKO_API_TYPE?.trim() || "pro").toLowerCase();
  if (!key) {
    return { baseUrl: PUBLIC_CG_BASE, headers: {}, mode: "public" };
  }
  if (type === "pro") {
    return {
      baseUrl: PRO_CG_BASE,
      headers: { "x-cg-pro-api-key": key },
      mode: "analyst",
    };
  }
  return {
    baseUrl: PUBLIC_CG_BASE,
    headers: { "x-cg-demo-api-key": key },
    mode: "demo",
  };
}

export async function fetchCoinGecko<T>(path: string, ttlMs = 20_000): Promise<T> {
  const cacheKey = `cg:${path}`;
  const cached = getCached<T>(cacheKey);
  if (cached) return cached;

  const { baseUrl, headers } = getCoinGeckoConfig();
  const res = await fetch(`${baseUrl}${path}`, {
    headers: { Accept: "application/json", ...headers },
    next: { revalidate: 60 },
  });

  // Fallback to public API if a configured key fails or hits tier mismatch
  if (!res.ok && baseUrl !== PUBLIC_CG_BASE) {
    const fallbackRes = await fetch(`${PUBLIC_CG_BASE}${path}`, {
      headers: { Accept: "application/json" },
    });
    if (fallbackRes.ok) {
      const data = (await fallbackRes.json()) as T;
      setCached(cacheKey, data, ttlMs);
      return data;
    }
  }

  if (!res.ok) {
    throw new Error(`CoinGecko API error (${res.status})`);
  }

  const data = (await res.json()) as T;
  setCached(cacheKey, data, ttlMs);
  return data;
}

export async function fetchGeckoTerminal<T>(path: string, ttlMs = 20_000): Promise<T> {
  const cacheKey = `gt:${path}`;
  const cached = getCached<T>(cacheKey);
  if (cached) return cached;

  const res = await fetch(`${GECKOTERMINAL_BASE}${path}`, {
    headers: { Accept: "application/json;version=20230302" },
    next: { revalidate: 60 },
  });

  if (!res.ok) {
    throw new Error(`GeckoTerminal API error (${res.status})`);
  }

  const data = (await res.json()) as T;
  setCached(cacheKey, data, ttlMs);
  return data;
}

export interface GeckoTokenMarket {
  address: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  priceUsd: number | null;
  priceChange24h: number | null;
  volume24hUsd: number | null;
  fdvUsd: number | null;
  marketCapUsd: number | null;
  reserveUsd: number | null;
  topPoolName: string | null;
  topPoolDex: string | null;
  poolCreatedAt: string | null;
  coingeckoCoinId: string | null;
}

interface GtTokenResponse {
  data?: {
    attributes?: {
      address?: string;
      name?: string;
      symbol?: string;
      image_url?: string;
      price_usd?: string;
      fdv_usd?: string;
      market_cap_usd?: string;
      total_reserve_in_usd?: string;
      volume_usd?: { h24?: string };
      coingecko_coin_id?: string;
    };
    relationships?: {
      top_pools?: { data?: Array<{ id?: string }> };
    };
  };
  included?: Array<{
    id?: string;
    type?: string;
    attributes?: {
      name?: string;
      pool_created_at?: string;
      reserve_in_usd?: string;
      price_change_percentage?: { h24?: string };
    };
    relationships?: {
      dex?: { data?: { id?: string } };
    };
  }>;
}

export async function getSolanaTokenOnchainMarket(mintAddress: string): Promise<GeckoTokenMarket | null> {
  try {
    const res = await fetchGeckoTerminal<GtTokenResponse>(
      `/networks/solana/tokens/${encodeURIComponent(mintAddress)}?include=top_pools`,
      20_000
    );
    const attr = res.data?.attributes;
    if (!attr) return null;

    const topPoolId = res.data?.relationships?.top_pools?.data?.[0]?.id;
    const topPool = res.included?.find((item) => item.id === topPoolId) ?? res.included?.[0];

    const toNum = (val?: string | null): number | null => {
      if (val === undefined || val === null || val === "") return null;
      const parsed = Number(val);
      return Number.isFinite(parsed) ? parsed : null;
    };

    return {
      address: attr.address || mintAddress,
      name: attr.name || "Unknown Token",
      symbol: attr.symbol || "???",
      imageUrl: attr.image_url && !attr.image_url.includes("missing.png") ? attr.image_url : null,
      priceUsd: toNum(attr.price_usd),
      priceChange24h: toNum(topPool?.attributes?.price_change_percentage?.h24),
      volume24hUsd: toNum(attr.volume_usd?.h24),
      fdvUsd: toNum(attr.fdv_usd),
      marketCapUsd: toNum(attr.market_cap_usd),
      reserveUsd: toNum(attr.total_reserve_in_usd) ?? toNum(topPool?.attributes?.reserve_in_usd),
      topPoolName: topPool?.attributes?.name || null,
      topPoolDex: topPool?.relationships?.dex?.data?.id || null,
      poolCreatedAt: topPool?.attributes?.pool_created_at || null,
      coingeckoCoinId: attr.coingecko_coin_id || null,
    };
  } catch {
    return null;
  }
}

export async function getSolanaTokenPricesBatch(
  mintAddresses: string[]
): Promise<Record<string, number>> {
  const unique = Array.from(new Set(mintAddresses.filter(Boolean)));
  if (unique.length === 0) return {};

  const prices: Record<string, number> = {};
  // GeckoTerminal simple token price endpoint supports up to 30 addresses per call
  for (let i = 0; i < unique.length; i += 30) {
    const chunk = unique.slice(i, i + 30);
    try {
      const res = await fetchGeckoTerminal<{
        data?: { attributes?: { token_prices?: Record<string, string | null> } };
      }>(`/simple/networks/solana/token_prices/${chunk.join(",")}`, 45_000);
      const tokenPrices = res.data?.attributes?.token_prices || {};
      for (const [addr, priceStr] of Object.entries(tokenPrices)) {
        const num = Number(priceStr);
        if (Number.isFinite(num) && num > 0) {
          prices[addr] = num;
        }
      }
    } catch {
      // Continue gracefully if one batch fails
    }
  }
  return prices;
}

export async function getCoinMarketChart(
  coinId: string,
  days: number
): Promise<Array<[number, number]>> {
  const data = await fetchCoinGecko<{ prices?: Array<[number, number]> }>(
    `/coins/${encodeURIComponent(coinId)}/market_chart?vs_currency=usd&days=${days}`,
    120_000
  );
  return Array.isArray(data.prices) ? data.prices : [];
}

export async function getSolUsdPrice(): Promise<number | null> {
  try {
    const data = await fetchCoinGecko<{ solana?: { usd?: number } }>(
      "/simple/price?ids=solana&vs_currencies=usd",
      20_000
    );
    return typeof data.solana?.usd === "number" ? data.solana.usd : null;
  } catch {
    return null;
  }
}

export async function getCoinSparkline7d(coinId: string): Promise<number[]> {
  try {
    const prices = await getCoinMarketChart(coinId, 7);
    if (prices.length <= 28) return prices.map((p) => p[1]);
    const step = Math.floor(prices.length / 28);
    const sampled: number[] = [];
    for (let i = 0; i < prices.length; i += step) {
      sampled.push(prices[i][1]);
    }
    return sampled;
  } catch {
    return [];
  }
}
