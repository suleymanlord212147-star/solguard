"use client";

import React, { useEffect, useState } from "react";
import { ArrowLeftRight, ShieldCheck, TrendingUp, Wallet } from "lucide-react";
import CompareTokensPanel from "@/components/CompareTokensPanel";
import DcaSimulatorPanel from "@/components/DcaSimulatorPanel";
import TokenSafetyPanel from "@/components/TokenSafetyPanel";
import WalletScannerPanel from "@/components/WalletScannerPanel";
import WelcomeTourModal, { TOUR_STORAGE_KEY, TourTriggerButton } from "@/components/WelcomeTourModal";

type ActiveTab = "token" | "compare" | "wallet" | "dca";

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("token");
  const [solPrice, setSolPrice] = useState<number | null>(null);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab === "token" || tab === "compare" || tab === "wallet" || tab === "dca") {
      setActiveTab(tab);
    }
    try {
      if (!window.localStorage.getItem(TOUR_STORAGE_KEY)) {
        setTourOpen(true);
      }
    } catch {
      // Ignore storage errors
    }
    const loadPulse = () => {
      fetch("/api/trending")
        .then((r) => r.json())
        .then((d: { solPriceUsd?: number | null }) => {
          if (typeof d.solPriceUsd === "number") setSolPrice(d.solPriceUsd);
        })
        .catch(() => {});
    };
    loadPulse();
    const timer = setInterval(loadPulse, 30_000);
    return () => clearInterval(timer);
  }, []);

  function closeTour() {
    setTourOpen(false);
    setTourStep(0);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(TOUR_STORAGE_KEY, "1");
      } catch {
        // Ignore storage errors
      }
    }
  }

  function switchTab(tab: ActiveTab) {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", tab);
      window.history.replaceState({}, "", url.toString());
    }
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#070b14] text-slate-100">
      {/* Ambient Cyber Grid & Glow */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="cyber-grid-bg absolute inset-0 opacity-70" />
        <div className="animate-float-slow absolute -left-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/12 blur-[120px]" />
        <div className="animate-float-slow absolute -right-32 top-1/3 h-96 w-96 rounded-full bg-teal-500/10 blur-[130px]" />
      </div>

      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-[#0a101d]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center justify-between gap-4 px-4 py-4">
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
                  <span className="hidden items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-200 sm:inline-flex">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    SOL ${solPrice.toFixed(2)} · Live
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
              }`}
            >
              <ShieldCheck className="h-4 w-4" /> Token Check
            </button>
            <button
              type="button"
              onClick={() => switchTab("compare")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                activeTab === "compare"
                  ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20"
                  : "border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white"
              }`}
            >
              <ArrowLeftRight className="h-4 w-4" /> Compare
            </button>
            <button
              type="button"
              onClick={() => switchTab("wallet")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                activeTab === "wallet"
                  ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20"
                  : "border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white"
              }`}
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
              }`}
            >
              <TrendingUp className="h-4 w-4" /> DCA Simulator
            </button>
            <TourTriggerButton
              onClick={() => {
                setTourStep(0);
                switchTab("token");
                setTourOpen(true);
              }}
            />
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1680px] px-4 py-8">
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

        {activeTab === "token" && <TokenSafetyPanel />}
        {activeTab === "compare" && <CompareTokensPanel />}
        {activeTab === "wallet" && <WalletScannerPanel />}
        {activeTab === "dca" && <DcaSimulatorPanel />}
      </main>

      <WelcomeTourModal
        open={tourOpen}
        step={tourStep}
        onClose={closeTour}
        onStepChange={(nextStep, tab) => {
          setTourStep(nextStep);
          switchTab(tab);
        }}
      />

      {/* Attribution Footer per CoinGecko Brand Guidelines */}
      <footer className="mt-12 border-t border-slate-800/80 bg-[#0a101d]/70 py-6">
        <div className="mx-auto flex max-w-[1680px] flex-col items-center justify-between gap-3 px-4 text-xs text-slate-400 sm:flex-row">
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
