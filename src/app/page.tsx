"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck, TrendingUp, Wallet } from "lucide-react";
import DcaSimulatorPanel from "@/components/DcaSimulatorPanel";
import TokenSafetyPanel from "@/components/TokenSafetyPanel";
import WalletScannerPanel from "@/components/WalletScannerPanel";
import WelcomeTourModal from "@/components/WelcomeTourModal";

type ActiveTab = "token" | "wallet" | "dca";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("token");
  const [solPrice, setSolPrice] = useState<number | null>(null);
  const [tourHighlightTab, setTourHighlightTab] = useState<ActiveTab | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab === "token" || tab === "wallet" || tab === "dca") {
      setActiveTab(tab);
    }
    fetch("/api/trending")
      .then((r) => r.json())
      .then((d: { solPriceUsd?: number | null }) => {
        if (typeof d.solPriceUsd === "number") setSolPrice(d.solPriceUsd);
      })
      .catch(() => {});
  }, []);

  function switchTab(tab: ActiveTab) {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState({}, "", url.toString());
    }
  }

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-[#0a101d]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950 shadow-lg shadow-emerald-500/20">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">SolGuard</h1>
                <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                  Solana Consumer Companion
                </span>
                {solPrice !== null && (
                  <span className="hidden rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-200 sm:inline-block">
                    SOL ${solPrice.toFixed(2)}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Plain-English token safety, read-only wallet health & real-data DCA simulator
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => switchTab("token")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                activeTab === "token"
                  ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20"
                  : "border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white"
              } ${tourHighlightTab === "token" ? "ring-2 ring-emerald-300 ring-offset-2 ring-offset-[#0a101d]" : ""}`}
            >
              <ShieldCheck className="h-4 w-4" /> Token Check
            </button>
            <button
              type="button"
              onClick={() => switchTab("wallet")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                activeTab === "wallet"
                  ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20"
                  : "border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white"
              } ${tourHighlightTab === "wallet" ? "ring-2 ring-teal-300 ring-offset-2 ring-offset-[#0a101d]" : ""}`}
            >
              <Wallet className="h-4 w-4" /> Wallet Health
            </button>
            <button
              type="button"
              onClick={() => switchTab("dca")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                activeTab === "dca"
                  ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20"
                  : "border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white"
              } ${tourHighlightTab === "dca" ? "ring-2 ring-purple-300 ring-offset-2 ring-offset-[#0a101d]" : ""}`}
            >
              <TrendingUp className="h-4 w-4" /> DCA Simulator
            </button>
            <WelcomeTourModal
              onJumpTab={switchTab}
              onTourStateChange={setTourHighlightTab}
            />
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* Beginner-friendly 3-step quick guide */}
        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => switchTab("token")}
            className={`rounded-xl border p-3.5 text-left transition ${
              activeTab === "token"
                ? "border-emerald-500/40 bg-emerald-500/10"
                : "border-slate-800/80 bg-slate-900/50 hover:border-slate-700"
            }`}
          >
            <div className="text-xs font-semibold text-emerald-400">1. Before You Swap</div>
            <div className="mt-0.5 text-xs text-slate-300">
              Check mint/freeze authority & real DEX liquidity in plain English.
            </div>
          </button>
          <button
            type="button"
            onClick={() => switchTab("wallet")}
            className={`rounded-xl border p-3.5 text-left transition ${
              activeTab === "wallet"
                ? "border-emerald-500/40 bg-emerald-500/10"
                : "border-slate-800/80 bg-slate-900/50 hover:border-slate-700"
            }`}
          >
            <div className="text-xs font-semibold text-teal-400">2. Check Your Wallet</div>
            <div className="mt-0.5 text-xs text-slate-300">
              See verified USD value & spot unpriced airdrop spam tokens safely.
            </div>
          </button>
          <button
            type="button"
            onClick={() => switchTab("dca")}
            className={`rounded-xl border p-3.5 text-left transition ${
              activeTab === "dca"
                ? "border-emerald-500/40 bg-emerald-500/10"
                : "border-slate-800/80 bg-slate-900/50 hover:border-slate-700"
            }`}
          >
            <div className="text-xs font-semibold text-purple-400">3. Plan Steady Buys</div>
            <div className="mt-0.5 text-xs text-slate-300">
              Test weekly DCA outcomes using real CoinGecko price history.
            </div>
          </button>
        </div>

        <div
          className={
            tourHighlightTab === activeTab
              ? "rounded-2xl ring-2 ring-emerald-400/80 ring-offset-4 ring-offset-[#070b14] transition-all"
              : ""
          }
        >
          {tourHighlightTab === activeTab && (
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
              ↓ Start here — highlighted tool for Step{" "}
              {tourHighlightTab === "token" ? "1" : tourHighlightTab === "wallet" ? "2" : "3"}
            </div>
          )}
          {activeTab === "token" && <TokenSafetyPanel />}
          {activeTab === "wallet" && <WalletScannerPanel />}
          {activeTab === "dca" && <DcaSimulatorPanel />}
        </div>
      </main>

      {/* Attribution Footer per CoinGecko Brand Guidelines */}
      <footer className="mt-12 border-t border-slate-800/80 bg-[#0a101d]/70 py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-400 sm:flex-row">
          <p>
            SolGuard — Read-only educational safety & analytics tool for everyday Solana users. Not financial advice.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="https://www.coingecko.com/en/api"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-emerald-400 hover:underline"
            >
              Powered by CoinGecko API
            </a>
            <a
              href="https://www.geckoterminal.com"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-teal-400 hover:underline"
            >
              On-chain data provided by GeckoTerminal
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
