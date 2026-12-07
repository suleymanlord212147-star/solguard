"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, Shield, Wallet } from "lucide-react";

interface WalletApiResponse {
  address: string;
  solBalance: number;
  solPriceUsd: number | null;
  solUsdValue: number | null;
  totalPortfolioUsd: number;
  verifiedCount: number;
  flaggedCount: number;
  verifiedTokens: Array<{
    mint: string;
    symbol: string;
    name: string;
    program: string;
    amount: number;
    priceUsd: number | null;
    valueUsd: number | null;
    status: string;
  }>;
  flaggedTokens: Array<{
    mint: string;
    symbol: string;
    name: string;
    program: string;
    amount: number;
    priceUsd: number | null;
    valueUsd: number | null;
    status: string;
  }>;
  error?: string;
}

const SAMPLE_WALLETS = [
  {
    label: "Solana Foundation Treasury",
    address: "vines1vzrYbzLMRdu58ou5XTby4qAqVRLmqo36NKPTg",
  },
  {
    label: "Jupiter Aggregator Authority",
    address: "JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4",
  },
];

declare global {
  interface Window {
    solana?: {
      isPhantom?: boolean;
      connect: () => Promise<{ publicKey: { toString: () => string } }>;
    };
  }
}

export default function WalletScannerPanel() {
  const [address, setAddress] = useState(SAMPLE_WALLETS[0].address);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<WalletApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function scanWallet(target: string) {
    const clean = target.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/wallet?address=${encodeURIComponent(clean)}`);
      const json = (await res.json()) as WalletApiResponse;
      if (!res.ok) {
        setError(json.error || "Unable to inspect this wallet.");
        setData(null);
      } else {
        setData(json);
      }
    } catch {
      setError("Network error while querying Solana RPC.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  async function connectPhantomReadOnly() {
    if (typeof window === "undefined" || !window.solana?.connect) {
      setError("No Phantom browser wallet detected. You can paste any Solana address above instead.");
      return;
    }
    try {
      const resp = await window.solana.connect();
      const pub = resp.publicKey.toString();
      setAddress(pub);
      await scanWallet(pub);
    } catch {
      setError("Wallet connection was cancelled.");
    }
  }

  return (
    <div className="space-y-6">
      <div id="tour-target-wallet" className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-white">Read-Only Wallet Health & Spam Detector</h2>
            <p className="text-sm text-slate-400">
              Inspect any Solana wallet without signing transactions. Verified tokens are valued via CoinGecko; zero-liquidity or unpriced tokens are flagged as dust/spam.
            </p>
          </div>
          <button
            type="button"
            onClick={connectPhantomReadOnly}
            className="inline-flex items-center gap-2 rounded-xl border border-purple-500/40 bg-purple-500/15 px-3.5 py-2 text-xs font-semibold text-purple-200 transition hover:bg-purple-500/25"
          >
            <Wallet className="h-3.5 w-3.5" /> Connect Phantom (Read-Only)
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            scanWallet(address);
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Paste any Solana public wallet address..."
            className="flex-1 rounded-xl border border-slate-700 bg-slate-950/90 px-4 py-3 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-emerald-400"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {loading ? "Scanning Wallet..." : "Scan Wallet"}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500">Try sample:</span>
          {SAMPLE_WALLETS.map((w) => (
            <button
              key={w.address}
              type="button"
              onClick={() => {
                setAddress(w.address);
                scanWallet(w.address);
              }}
              className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs text-slate-300 transition hover:border-slate-700 hover:text-white"
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {data && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Estimated Portfolio</div>
              <div className="mt-1 text-2xl font-bold text-white">
                ${data.totalPortfolioUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Native SOL Balance</div>
              <div className="mt-1 text-2xl font-bold text-emerald-300">
                {data.solBalance.toFixed(4)} SOL
              </div>
              <div className="text-xs text-slate-400">
                {data.solUsdValue !== null ? `≈ $${data.solUsdValue.toFixed(2)}` : ""}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Verified Priced Tokens</div>
              <div className="mt-1 flex items-center gap-2 text-2xl font-bold text-white">
                <CheckCircle2 className="h-5 w-5 text-emerald-400" /> {data.verifiedCount}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Flagged Dust / Unpriced</div>
              <div className="mt-1 flex items-center gap-2 text-2xl font-bold text-amber-300">
                <AlertTriangle className="h-5 w-5 text-amber-400" /> {data.flaggedCount}
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Verified Tokens */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="mb-3 flex items-center gap-2">
                <Shield className="h-4 w-4 text-emerald-400" />
                <h3 className="text-base font-semibold text-white">Verified Market-Priced Holdings</h3>
              </div>
              {data.verifiedTokens.length === 0 ? (
                <p className="text-sm text-slate-400">No verified priced SPL tokens found in this wallet.</p>
              ) : (
                <div className="space-y-2.5">
                  {data.verifiedTokens.map((t) => (
                    <div
                      key={t.mint}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-3 text-sm"
                    >
                      <div>
                        <div className="font-semibold text-white">{t.symbol}</div>
                        <div className="text-xs text-slate-400">
                          {t.amount.toLocaleString("en-US", { maximumFractionDigits: 4 })} · {t.program}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-emerald-300">
                          ${(t.valueUsd ?? 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </div>
                        <div className="text-xs text-slate-400">
                          ${(t.priceUsd ?? 0).toFixed(4)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Spam / Dust */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
              <div className="mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                <h3 className="text-base font-semibold text-white">Flagged Unpriced / Potential Dust</h3>
              </div>
              <p className="mb-3 text-xs text-slate-400">
                Beginners should avoid visiting links inside unknown airdrop tokens with zero CoinGecko market liquidity.
              </p>
              {data.flaggedTokens.length === 0 ? (
                <p className="text-sm text-emerald-300">Clean wallet! No unpriced or dust tokens detected.</p>
              ) : (
                <div className="space-y-2">
                  {data.flaggedTokens.map((t) => (
                    <div
                      key={t.mint}
                      className="flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-100">{t.symbol}</span>{" "}
                        <span className="font-mono text-slate-400">
                          ({t.mint.slice(0, 6)}...{t.mint.slice(-4)})
                        </span>
                      </div>
                      <span className="rounded bg-amber-500/15 px-2 py-0.5 font-semibold uppercase text-amber-300">
                        {t.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
