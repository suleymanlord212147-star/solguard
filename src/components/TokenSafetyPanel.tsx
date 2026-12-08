"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Flame,
  RefreshCw,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Star,
  XCircle,
} from "lucide-react";
import RiskRadarSvg from "@/components/RiskRadarSvg";

interface TokenPreset {
  symbol: string;
  name: string;
  mint: string;
}

const PRESETS: TokenPreset[] = [
  { symbol: "SOL", name: "Solana", mint: "So11111111111111111111111111111111111111112" },
  { symbol: "JUP", name: "Jupiter", mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN" },
  { symbol: "BONK", name: "Bonk", mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" },
  { symbol: "WIF", name: "dogwifhat", mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" },
  { symbol: "PYTH", name: "Pyth Network", mint: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3" },
  { symbol: "USDC", name: "USD Coin", mint: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" },
];

interface TokenApiResponse {
  mint: string;
  onchain: {
    mintAddress: string;
    isValidMint: boolean;
    program: string;
    mintAuthority: string | null;
    freezeAuthority: string | null;
    supplyFormatted: number | null;
    decimals: number | null;
  };
  market: {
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
  } | null;
  sparkline7d: number[];
  safety: {
    score: number;
    riskLevel: "low" | "caution" | "high";
    verdictTitle: string;
    verdictSummary: string;
    checks: Array<{
      id: string;
      label: string;
      status: "pass" | "warn" | "fail";
      plainEnglish: string;
    }>;
  };
  error?: string;
}

function formatUsd(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return "—";
  if (val >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  if (val >= 1) return `$${val.toFixed(2)}`;
  return `$${val.toFixed(6)}`;
}

function Sparkline({ data }: { data: number[] }) {
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const width = 220;
  const height = 56;

  const pts = data
    .map((val, idx) => {
      const x = (idx / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 8) - 4;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const isUp = data[data.length - 1] >= data[0];
  const stroke = isUp ? "#34d399" : "#fb7185";

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-14 w-full overflow-visible">
      <polyline
        fill="none"
        stroke={stroke}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts}
      />
    </svg>
  );
}

export default function TokenSafetyPanel() {
  const [mintInput, setMintInput] = useState(`${PRESETS[0].symbol} (${PRESETS[0].name})`);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<TokenApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [trending, setTrending] = useState<
    Array<{
      mint: string;
      symbol: string;
      name: string;
      change24h: number | null;
    }>
  >([]);
  const [copiedState, setCopiedState] = useState<"link" | "report" | "badge" | null>(null);
  const [tradeSizeUsd, setTradeSizeUsd] = useState<number>(1000);
  const [watchlist, setWatchlist] = useState<Array<{ mint: string; symbol: string; score: number }>>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem("solguard_watchlist_v1");
      if (saved) setWatchlist(JSON.parse(saved));
    } catch {
      // Ignore storage errors
    }
  }, []);

  function toggleWatchlist() {
    if (!data) return;
    const symbol = data.market?.symbol || data.mint.slice(0, 4);
    setWatchlist((prev) => {
      const exists = prev.some((w) => w.mint === data.mint);
      const next = exists
        ? prev.filter((w) => w.mint !== data.mint)
        : [{ mint: data.mint, symbol, score: data.safety.score }, ...prev].slice(0, 8);
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem("solguard_watchlist_v1", JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
      }
      return next;
    });
  }

  function copySecurityBadge() {
    if (!data || typeof window === "undefined") return;
    const symbol = data.market?.symbol || "SPL";
    const color =
      data.safety.riskLevel === "low" ? "10b981" : data.safety.riskLevel === "caution" ? "f59e0b" : "f43f5e";
    const md = `[![SolGuard ${symbol} Safety ${data.safety.score}/100](https://img.shields.io/badge/SolGuard_${encodeURIComponent(
      symbol
    )}-${data.safety.score}%2F100-${color})](https://solguard-five.vercel.app/?tab=token&mint=${data.mint})`;
    navigator.clipboard.writeText(md);
    setCopiedState("badge");
    setTimeout(() => setCopiedState(null), 2000);
  }

  function resolveMintInput(raw: string): string {
    const clean = raw.trim();
    const matchedPreset = PRESETS.find(
      (p) =>
        `${p.symbol} (${p.name})`.toLowerCase() === clean.toLowerCase() ||
        p.symbol.toLowerCase() === clean.toLowerCase()
    );
    if (matchedPreset) return matchedPreset.mint;
    const matchedTrending = trending.find(
      (t) =>
        `${t.symbol} (${t.name})`.toLowerCase() === clean.toLowerCase() ||
        t.symbol.toLowerCase() === clean.toLowerCase()
    );
    return matchedTrending ? matchedTrending.mint : clean;
  }

  async function runCheck(targetMintOrLabel: string, updateUrl = true, displayLabel?: string) {
    const clean = resolveMintInput(targetMintOrLabel);
    if (!clean) return;
    if (displayLabel) {
      setMintInput(displayLabel);
    }
    setLoading(true);
    setError(null);
    if (updateUrl && typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", "token");
      url.searchParams.set("mint", clean);
      window.history.replaceState({}, "", url.toString());
    }
    try {
      const res = await fetch(`/api/token?mint=${encodeURIComponent(clean)}`);
      const json = (await res.json()) as TokenApiResponse;
      if (!res.ok) {
        setError(json.error || "Unable to analyze this token.");
        setData(null);
      } else {
        setData(json);
      }
    } catch {
      setError("Network error while contacting Solana RPC / CoinGecko.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const params =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const urlMint = params?.get("mint")?.trim();
    const presetForUrl = urlMint ? PRESETS.find((p) => p.mint === urlMint) : PRESETS[0];
    if (presetForUrl) {
      setMintInput(`${presetForUrl.symbol} (${presetForUrl.name})`);
      runCheck(presetForUrl.mint, false);
    } else if (urlMint) {
      setMintInput(urlMint);
      runCheck(urlMint, false);
    }

    const loadTrending = () => {
      fetch("/api/trending")
        .then((r) => r.json())
        .then((json: { trending?: typeof trending }) => {
          if (Array.isArray(json.trending)) {
            setTrending(json.trending);
          }
        })
        .catch(() => {});
    };
    loadTrending();

    const interval = setInterval(() => {
      loadTrending();
      setMintInput((curr) => {
        const clean = resolveMintInput(curr);
        if (clean) {
          fetch(`/api/token?mint=${encodeURIComponent(clean)}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((json: TokenApiResponse | null) => {
              if (json && !json.error) setData(json);
            })
            .catch(() => {});
        }
        return curr;
      });
    }, 30_000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function copyShareLink() {
    if (!data || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "token");
    url.searchParams.set("mint", data.mint);
    navigator.clipboard.writeText(url.toString());
    setCopiedState("link");
    setTimeout(() => setCopiedState(null), 2000);
  }

  function copySafetyReport() {
    if (!data || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("tab", "token");
    url.searchParams.set("mint", data.mint);
    const summary = [
      `SolGuard Token Safety Report: ${data.market?.name || "Solana Token"} (${data.market?.symbol || "SPL"})`,
      `Score: ${data.safety.score}/100 — ${data.safety.verdictTitle}`,
      `Price: ${formatUsd(data.market?.priceUsd)} | Liquidity: ${formatUsd(data.market?.reserveUsd)} | 24h Vol: ${formatUsd(data.market?.volume24hUsd)}`,
      `Mint Authority: ${data.onchain.mintAuthority ? "Active" : "Revoked"} | Freeze Authority: ${data.onchain.freezeAuthority ? "Active" : "Disabled"}`,
      `Inspect live: ${url.toString()}`,
    ].join("\n");
    navigator.clipboard.writeText(summary);
    setCopiedState("report");
    setTimeout(() => setCopiedState(null), 2000);
  }

  function downloadSafetyReport() {
    if (!data || typeof window === "undefined") return;
    const lines = [
      `SOLGUARD TOKEN SAFETY CERTIFICATE`,
      `Generated: ${new Date().toISOString()}`,
      `========================================`,
      `Token: ${data.market?.name || "Solana Token"} (${data.market?.symbol || "SPL"})`,
      `Mint: ${data.mint}`,
      `Safety Score: ${data.safety.score}/100 (${data.safety.verdictTitle})`,
      `Summary: ${data.safety.verdictSummary}`,
      ``,
      `ON-CHAIN AUTHORITIES`,
      `- Program: ${data.onchain.program}`,
      `- Mint Authority: ${data.onchain.mintAuthority ? `ACTIVE (${data.onchain.mintAuthority})` : "REVOKED (Safe)"}`,
      `- Freeze Authority: ${data.onchain.freezeAuthority ? `ACTIVE (${data.onchain.freezeAuthority})` : "DISABLED (Safe)"}`,
      ``,
      `MARKET METRICS (CoinGecko & GeckoTerminal)`,
      `- Price: ${formatUsd(data.market?.priceUsd)}`,
      `- DEX Liquidity: ${formatUsd(data.market?.reserveUsd)}`,
      `- 24h Volume: ${formatUsd(data.market?.volume24hUsd)}`,
      `- Market Cap / FDV: ${formatUsd(data.market?.marketCapUsd ?? data.market?.fdvUsd)}`,
    ].join("\n");
    const blob = new Blob([lines], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `solguard-${(data.market?.symbol || "token").toLowerCase()}-safety.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const riskBadgeStyle =
    data?.safety.riskLevel === "low"
      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
      : data?.safety.riskLevel === "caution"
      ? "border-amber-500/40 bg-amber-500/10 text-amber-300"
      : "border-rose-500/40 bg-rose-500/10 text-rose-300";

  return (
    <div className="space-y-6">
      {/* Search & Presets */}
      <div
        id="tour-target-token"
        className="glass-panel relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-xl backdrop-blur"
      >
        {loading && (
          <div className="animate-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-emerald-400/15 to-transparent" />
        )}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-white">Plain-English Solana Token Check</h2>
            <p className="text-sm text-slate-400">
              Paste any Solana token mint address to inspect Mint/Freeze authority, DEX liquidity, and CoinGecko market health.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
              Auto-Refresh 30s
            </span>
            <button
              type="button"
              onClick={() => runCheck(mintInput, false)}
              disabled={loading}
              title="Refresh live data now"
              className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-300 transition hover:border-emerald-500/40 hover:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCheck(mintInput);
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={mintInput}
              onChange={(e) => setMintInput(e.target.value)}
              placeholder="Paste Solana token mint address (e.g. JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN)"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 py-3 pl-10 pr-4 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-emerald-400"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Scanning..." : "Check Safety"}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500">Quick try:</span>
          {PRESETS.map((p) => {
            const label = `${p.symbol} (${p.name})`;
            const isActive = mintInput === label || data?.mint === p.mint;
            return (
              <button
                key={p.mint}
                type="button"
                onClick={() => runCheck(p.mint, true, label)}
                className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  isActive
                    ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-300"
                    : "border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700 hover:text-white"
                }`}
              >
                {p.symbol} · {p.name}
              </button>
            );
          })}
        </div>

        {trending.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300">
              <Flame className="h-3.5 w-3.5" /> Trending on Solana (GeckoTerminal):
            </span>
            {trending.map((t) => (
              <button
                key={t.mint}
                type="button"
                onClick={() => runCheck(t.mint, true, `${t.symbol} (${t.name})`)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/80 px-2.5 py-1 text-xs text-slate-200 transition hover:border-amber-400/50 hover:text-white"
              >
                <span className="font-semibold">{t.symbol}</span>
                {t.change24h !== null && (
                  <span className={t.change24h >= 0 ? "text-emerald-400" : "text-rose-400"}>
                    {t.change24h >= 0 ? "+" : ""}
                    {t.change24h.toFixed(1)}%
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {data && (
        <div className="animate-fade-up grid gap-6 lg:grid-cols-3">
          {/* Left: Score & Market Overview */}
          <div className="glass-panel space-y-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-5 backdrop-blur">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {data.market?.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={data.market.imageUrl}
                    alt={data.market.symbol}
                    className="h-11 w-11 rounded-full border border-slate-700 object-cover shadow-md shadow-emerald-500/10"
                  />
                ) : (
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-sm font-bold text-slate-200">
                    {data.market?.symbol?.slice(0, 3) || "SPL"}
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {data.market?.name || "Solana Token"}{" "}
                    <span className="text-sm font-normal text-slate-400">
                      {data.market?.symbol || ""}
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">{data.onchain.program}</p>
                </div>
              </div>

              {/* Animated Circular Safety Gauge */}
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90">
                  <circle
                    cx="32"
                    cy="32"
                    r="26"
                    fill="none"
                    stroke="rgba(30,41,59,0.9)"
                    strokeWidth="5"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="26"
                    fill="none"
                    stroke={
                      data.safety.riskLevel === "low"
                        ? "#34d399"
                        : data.safety.riskLevel === "caution"
                        ? "#fbbf24"
                        : "#fb7185"
                    }
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 26}
                    strokeDashoffset={2 * Math.PI * 26 * (1 - Math.min(100, Math.max(0, data.safety.score)) / 100)}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-base font-bold leading-none text-white">{data.safety.score}</span>
                  <span className="text-[9px] text-slate-400">/100</span>
                </div>
              </div>
            </div>

            <div className={`rounded-xl border p-3.5 ${riskBadgeStyle}`}>
              <div className="flex items-center gap-2 text-sm font-semibold">
                {data.safety.riskLevel === "low" ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <ShieldAlert className="h-4 w-4" />
                )}
                {data.safety.verdictTitle}
              </div>
              <p className="mt-1 text-xs leading-relaxed opacity-90">{data.safety.verdictSummary}</p>
            </div>

            {/* Sub-Score Risk Breakdown */}
            <div className="space-y-2 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Score Breakdown
              </div>
              {[
                {
                  label: "Authority Safety",
                  pct:
                    (data.onchain.mintAuthority ? 0 : 50) +
                    (data.onchain.freezeAuthority ? 0 : 50),
                },
                {
                  label: "Liquidity Depth",
                  pct: Math.min(
                    100,
                    Math.round(((data.market?.reserveUsd || 0) / 500_000) * 100)
                  ),
                },
                {
                  label: "24h Market Activity",
                  pct: Math.min(
                    100,
                    Math.round(((data.market?.volume24hUsd || 0) / 1_000_000) * 100)
                  ),
                },
              ].map((item) => (
                <div key={item.label}>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-slate-300">{item.label}</span>
                    <span className="font-mono text-emerald-300">{item.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        item.pct >= 70
                          ? "bg-emerald-400"
                          : item.pct >= 40
                          ? "bg-amber-400"
                          : "bg-rose-400"
                      }`}
                      style={{ width: `${item.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* 5-Axis Risk Radar */}
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-slate-400">
                  5-Axis Safety Radar
                </span>
                <button
                  type="button"
                  onClick={toggleWatchlist}
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                    watchlist.some((w) => w.mint === data.mint)
                      ? "border-amber-400/50 bg-amber-500/15 text-amber-300"
                      : "border-slate-700 bg-slate-900 text-slate-300 hover:text-white"
                  }`}
                >
                  <Star className="h-2.5 w-2.5" />
                  {watchlist.some((w) => w.mint === data.mint) ? "Saved" : "Watch"}
                </button>
              </div>
              <RiskRadarSvg
                axes={[
                  {
                    label: "Authority",
                    value: (data.onchain.mintAuthority ? 0 : 50) + (data.onchain.freezeAuthority ? 0 : 50),
                  },
                  {
                    label: "Liquidity",
                    value: Math.min(100, Math.round(((data.market?.reserveUsd || 0) / 500_000) * 100)),
                  },
                  {
                    label: "Volume",
                    value: Math.min(100, Math.round(((data.market?.volume24hUsd || 0) / 1_000_000) * 100)),
                  },
                  {
                    label: "Stability",
                    value: Math.max(
                      15,
                      Math.min(100, Math.round(100 - Math.abs(data.market?.priceChange24h || 0) * 1.5))
                    ),
                  },
                  {
                    label: "Overall",
                    value: data.safety.score,
                  },
                ]}
              />
            </div>

            {/* Trade Impact Guard */}
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-slate-400">
                  Trade Impact Guard
                </span>
                <div className="flex gap-1">
                  {[500, 5000, 50000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTradeSizeUsd(amt)}
                      className={`rounded px-1.5 py-0.5 text-[10px] font-medium transition ${
                        tradeSizeUsd === amt
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-slate-800 text-slate-300 hover:text-white"
                      }`}
                    >
                      ${amt >= 1000 ? `${amt / 1000}K` : amt}
                    </button>
                  ))}
                </div>
              </div>
              {(() => {
                const liq = data.market?.reserveUsd || 0;
                const impactPct = liq > 0 ? Math.min(99.9, (tradeSizeUsd / (liq + tradeSizeUsd)) * 100) : 100;
                const impactColor =
                  impactPct < 1 ? "text-emerald-300" : impactPct < 5 ? "text-amber-300" : "text-rose-300";
                return (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      Est. slippage for ${tradeSizeUsd.toLocaleString("en-US")} buy:
                    </span>
                    <span className={`font-mono font-bold ${impactColor}`}>
                      {liq > 0 ? `~${impactPct.toFixed(2)}%` : "No DEX Liq"}
                    </span>
                  </div>
                );
              })()}
            </div>

            {watchlist.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800/80 bg-slate-950/50 p-2.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">
                  Watchlist:
                </span>
                {watchlist.map((w) => (
                  <button
                    key={w.mint}
                    type="button"
                    onClick={() => runCheck(w.mint, true, w.symbol)}
                    className="rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] text-slate-200 hover:border-amber-400/50"
                  >
                    {w.symbol} ({w.score})
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-xs text-slate-400">Live Price</div>
                <div className="mt-1 font-semibold text-white">{formatUsd(data.market?.priceUsd)}</div>
                {data.market?.priceChange24h !== null && data.market?.priceChange24h !== undefined && (
                  <div
                    className={`mt-0.5 text-xs ${
                      data.market.priceChange24h >= 0 ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {data.market.priceChange24h >= 0 ? "+" : ""}
                    {data.market.priceChange24h.toFixed(2)}% (24h)
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-xs text-slate-400">DEX Liquidity</div>
                <div className="mt-1 font-semibold text-white">{formatUsd(data.market?.reserveUsd)}</div>
                <div className="mt-0.5 truncate text-xs text-slate-400">
                  {data.market?.topPoolDex || "Solana DEX"}
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-xs text-slate-400">24h Volume</div>
                <div className="mt-1 font-semibold text-white">{formatUsd(data.market?.volume24hUsd)}</div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="text-xs text-slate-400">Market Cap / FDV</div>
                <div className="mt-1 font-semibold text-white">
                  {formatUsd(data.market?.marketCapUsd ?? data.market?.fdvUsd)}
                </div>
              </div>
            </div>

            {data.sparkline7d.length > 1 && (
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
                  <span>7-Day Price Trend</span>
                  <span>CoinGecko</span>
                </div>
                <Sparkline data={data.sparkline7d} />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                onClick={copySafetyReport}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 py-2 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
              >
                {copiedState === "report" ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={copyShareLink}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2 text-xs font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                {copiedState === "link" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" /> Share
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={downloadSafetyReport}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2 text-xs font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-white"
              >
                <Download className="h-3.5 w-3.5" /> Export .txt
              </button>
              <button
                type="button"
                onClick={copySecurityBadge}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2 text-xs font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-white"
              >
                {copiedState === "badge" ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" /> Badge
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" /> Badge
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <a
                href={`https://solscan.io/token/${data.mint}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-700 bg-slate-950 py-2 text-[11px] font-medium text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                Solscan <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://solpulse-beta.vercel.app/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-cyan-500/30 bg-cyan-500/10 py-2 text-[11px] font-medium text-cyan-300 transition hover:bg-cyan-500/20"
              >
                SolPulse <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href="https://geckoscout.vercel.app/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-violet-500/30 bg-violet-500/10 py-2 text-[11px] font-medium text-violet-300 transition hover:bg-violet-500/20"
              >
                GeckoScout <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <details className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs text-slate-300">
              <summary className="cursor-pointer font-semibold text-emerald-300">
                New to Solana? Quick Safety Glossary
              </summary>
              <ul className="mt-2 space-y-1.5 text-slate-400">
                <li>
                  <strong className="text-slate-200">Mint Authority:</strong> Who can create more tokens. Revoked = fixed supply.
                </li>
                <li>
                  <strong className="text-slate-200">Freeze Authority:</strong> Whether an admin can lock transfers in wallets.
                </li>
                <li>
                  <strong className="text-slate-200">DEX Liquidity:</strong> Money in the pool so you can actually sell without big slippage.
                </li>
              </ul>
            </details>
          </div>

          {/* Right: Plain-English Breakdown */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-2">
            <h3 className="text-base font-semibold text-white">What This Means For You</h3>
            <p className="mt-1 text-xs text-slate-400">
              Every technical Solana & liquidity check translated into plain language.
            </p>

            <div className="mt-4 space-y-3">
              {data.safety.checks.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                >
                  {item.status === "pass" ? (
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                  ) : item.status === "warn" ? (
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                  ) : (
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{item.label}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                          item.status === "pass"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : item.status === "warn"
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-rose-500/15 text-rose-300"
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.plainEnglish}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
