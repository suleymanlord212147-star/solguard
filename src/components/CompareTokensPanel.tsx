"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeftRight, CheckCircle2, RefreshCw, ShieldAlert, ShieldCheck, Trophy } from "lucide-react";

const COMPARE_PRESETS = [
  { symbol: "JUP", name: "Jupiter", mint: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN" },
  { symbol: "BONK", name: "Bonk", mint: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263" },
  { symbol: "WIF", name: "dogwifhat", mint: "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm" },
  { symbol: "PYTH", name: "Pyth Network", mint: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3" },
  { symbol: "SOL", name: "Wrapped SOL", mint: "So11111111111111111111111111111111111111112" },
];

interface TokenSummary {
  mint: string;
  onchain: {
    program: string;
    mintAuthority: string | null;
    freezeAuthority: string | null;
  };
  market: {
    name: string;
    symbol: string;
    imageUrl: string | null;
    priceUsd: number | null;
    priceChange24h: number | null;
    reserveUsd: number | null;
    volume24hUsd: number | null;
  } | null;
  safety: {
    score: number;
    riskLevel: "low" | "caution" | "high";
    verdictTitle: string;
  };
}

function fmtUsd(val?: number | null): string {
  if (val === null || val === undefined || Number.isNaN(val)) return "—";
  if (val >= 1e9) return `$${(val / 1e9).toFixed(2)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(2)}M`;
  if (val >= 1e3) return `$${(val / 1e3).toFixed(1)}K`;
  if (val >= 1) return `$${val.toFixed(2)}`;
  return `$${val.toFixed(6)}`;
}

export default function CompareTokensPanel() {
  const [mintA, setMintA] = useState(COMPARE_PRESETS[0].mint);
  const [mintB, setMintB] = useState(COMPARE_PRESETS[1].mint);
  const [dataA, setDataA] = useState<TokenSummary | null>(null);
  const [dataB, setDataB] = useState<TokenSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runCompare(a = mintA, b = mintB) {
    setLoading(true);
    setError(null);
    try {
      const [resA, resB] = await Promise.all([
        fetch(`/api/token?mint=${encodeURIComponent(a.trim())}`),
        fetch(`/api/token?mint=${encodeURIComponent(b.trim())}`),
      ]);
      const [jsonA, jsonB] = await Promise.all([resA.json(), resB.json()]);
      if (!resA.ok || !resB.ok) {
        setError(jsonA.error || jsonB.error || "Could not load both tokens.");
      } else {
        setDataA(jsonA);
        setDataB(jsonB);
      }
    } catch {
      setError("Network error while comparing tokens.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runCompare(COMPARE_PRESETS[0].mint, COMPARE_PRESETS[1].mint);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const winner =
    dataA && dataB
      ? dataA.safety.score > dataB.safety.score
        ? "A"
        : dataB.safety.score > dataA.safety.score
        ? "B"
        : "TIE"
      : null;

  return (
    <div className="animate-fade-up space-y-6">
      <div
        id="tour-target-compare"
        className="glass-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-5 backdrop-blur"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-white">Head-to-Head Token Safety Compare</h2>
            <p className="text-sm text-slate-400">
              Compare two Solana tokens side-by-side on Mint/Freeze authority, DEX liquidity, and safety score.
            </p>
          </div>
          <button
            type="button"
            onClick={() => runCompare()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            {loading ? "Comparing..." : "Compare Live"}
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Token A Mint</label>
            <select
              value={mintA}
              onChange={(e) => {
                setMintA(e.target.value);
                runCompare(e.target.value, mintB);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-400"
            >
              {COMPARE_PRESETS.map((p) => (
                <option key={p.mint} value={p.mint}>
                  {p.symbol} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Token B Mint</label>
            <select
              value={mintB}
              onChange={(e) => {
                setMintB(e.target.value);
                runCompare(mintA, e.target.value);
              }}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-400"
            >
              {COMPARE_PRESETS.map((p) => (
                <option key={p.mint} value={p.mint}>
                  {p.symbol} — {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {dataA && dataB && (
        <div className="grid gap-6 md:grid-cols-2">
          {[
            { data: dataA, side: "A" as const },
            { data: dataB, side: "B" as const },
          ].map(({ data, side }) => {
            const isWinner = winner === side;
            return (
              <div
                key={side}
                className={`glass-panel rounded-2xl border p-5 backdrop-blur ${
                  isWinner
                    ? "border-emerald-500/50 bg-emerald-950/20"
                    : "border-slate-800 bg-slate-900/75"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {data.market?.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={data.market.imageUrl}
                        alt={data.market.symbol}
                        className="h-10 w-10 rounded-full border border-slate-700 object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-xs font-bold">
                        {data.market?.symbol || "SPL"}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-white">
                          {data.market?.name || "Solana Token"} ({data.market?.symbol || "SPL"})
                        </h3>
                        {isWinner && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                            <Trophy className="h-3 w-3" /> Safer Pick
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">{data.safety.verdictTitle}</p>
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-center">
                    <div className="text-lg font-bold text-emerald-300">{data.safety.score}</div>
                    <div className="text-[10px] text-slate-400">/100</div>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="text-slate-400">Live Price</div>
                    <div className="mt-1 font-semibold text-white">{fmtUsd(data.market?.priceUsd)}</div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="text-slate-400">DEX Liquidity</div>
                    <div className="mt-1 font-semibold text-white">{fmtUsd(data.market?.reserveUsd)}</div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="text-slate-400">24h Volume</div>
                    <div className="mt-1 font-semibold text-white">{fmtUsd(data.market?.volume24hUsd)}</div>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                    <div className="text-slate-400">Authorities</div>
                    <div className="mt-1 flex items-center gap-1 font-semibold">
                      {!data.onchain.mintAuthority && !data.onchain.freezeAuthority ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <ShieldCheck className="h-3.5 w-3.5" /> Both Revoked
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-300">
                          <ShieldAlert className="h-3.5 w-3.5" /> Active Authority
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {winner === "TIE" && dataA && dataB && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 p-3 text-xs text-slate-300">
          <ArrowLeftRight className="h-4 w-4 text-emerald-400" />
          <span>
            <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-emerald-400" />
            Both tokens tie at <strong>{dataA.safety.score}/100</strong> — compare DEX liquidity and 24h volume above.
          </span>
        </div>
      )}
    </div>
  );
}
