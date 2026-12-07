"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, HelpCircle, ShieldCheck, TrendingUp, Wallet, X } from "lucide-react";

const STORAGE_KEY = "solguard_tour_seen_v1";

const STEPS = [
  {
    tab: "token" as const,
    where: "Top Tab: Token Check",
    title: "1. Check Any Token Before You Swap",
    icon: ShieldCheck,
    accent: "text-emerald-400",
    bg: "bg-emerald-500/15 border-emerald-500/30",
    body: "Use the search bar (or click any Trending Solana token) in the Token Check tab to see a 0–100 safety score, Mint & Freeze authority status, and DEX liquidity in plain English.",
  },
  {
    tab: "wallet" as const,
    where: "Top Tab: Wallet Health",
    title: "2. Scan Your Wallet Without Signing",
    icon: Wallet,
    accent: "text-teal-400",
    bg: "bg-teal-500/15 border-teal-500/30",
    body: "Open the Wallet Health tab and paste any public Solana address (or connect Phantom in read-only mode) to check your USD portfolio value and isolate unpriced spam/dust tokens.",
  },
  {
    tab: "dca" as const,
    where: "Top Tab: DCA Simulator",
    title: "3. Test Steady Buys With Real History",
    icon: TrendingUp,
    accent: "text-purple-400",
    bg: "bg-purple-500/15 border-purple-500/30",
    body: "Switch to the DCA Simulator tab to choose an asset (SOL, JUP, BONK), weekly amount, and timeframe—and see actual historical outcomes powered by CoinGecko.",
  },
];

export default function WelcomeTourModal({
  onJumpTab,
}: {
  onJumpTab: (tab: "token" | "wallet" | "dca") => void;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const seen = window.localStorage.getItem(STORAGE_KEY);
      if (!seen) {
        setOpen(true);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  function closeTour() {
    setOpen(false);
    setStep(0);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  const current = STEPS[step];
  const Icon = current.icon;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setStep(0);
          setOpen(true);
        }}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-white"
        title="Open 3-step quick guide"
      >
        <HelpCircle className="h-3.5 w-3.5 text-emerald-400" /> Guide
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#0c1322] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                Quick Start · Step {step + 1} of {STEPS.length}
              </span>
              <button
                type="button"
                onClick={closeTour}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                Skip <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="mt-5 flex items-start gap-4">
              <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${current.bg}`}>
                <Icon className={`h-6 w-6 ${current.accent}`} />
              </div>
              <div>
                <div className={`text-[11px] font-semibold uppercase tracking-wider ${current.accent}`}>
                  Where to find it: {current.where}
                </div>
                <h3 className="mt-0.5 text-lg font-bold text-white">{current.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">{current.body}</p>
                <button
                  type="button"
                  onClick={() => {
                    onJumpTab(current.tab);
                    closeTour();
                  }}
                  className="mt-3 inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:border-emerald-500/40"
                >
                  Open {current.where.replace("Top Tab: ", "")} now →
                </button>
              </div>
            </div>

            {/* Step indicators */}
            <div className="mt-6 flex items-center justify-between border-t border-slate-800 pt-4">
              <div className="flex gap-1.5">
                {STEPS.map((s, idx) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => setStep(idx)}
                    aria-label={`Step ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === step ? "w-6 bg-emerald-400" : "w-2 bg-slate-700 hover:bg-slate-600"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const prev = step - 1;
                      setStep(prev);
                      onJumpTab(STEPS[prev].tab);
                    }}
                    className="rounded-xl border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                  >
                    Back
                  </button>
                )}
                {step < STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      const next = step + 1;
                      setStep(next);
                      onJumpTab(STEPS[next].tab);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                  >
                    Next <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onJumpTab("token");
                      closeTour();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                  >
                    Start Exploring <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
