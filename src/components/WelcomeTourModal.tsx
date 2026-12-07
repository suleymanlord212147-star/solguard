"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, HelpCircle, ShieldCheck, TrendingUp, Wallet, X } from "lucide-react";

const STORAGE_KEY = "solguard_tour_seen_v2";

const STEPS = [
  {
    tab: "token" as const,
    where: "Token Check → Search Bar & Presets (highlighted)",
    title: "1. Check Any Token Before You Swap",
    icon: ShieldCheck,
    accent: "text-emerald-400",
    bg: "bg-emerald-500/15 border-emerald-500/30",
    body: "Paste a Solana token address in the highlighted search box—or click a Quick Try / Trending token—to see a 0–100 safety score, Mint & Freeze authority, and DEX liquidity.",
  },
  {
    tab: "wallet" as const,
    where: "Wallet Health → Address Input & Phantom (highlighted)",
    title: "2. Scan Your Wallet Without Signing",
    icon: Wallet,
    accent: "text-teal-400",
    bg: "bg-teal-500/15 border-teal-500/30",
    body: "Paste any public Solana address in the highlighted input above (or click Connect Phantom) to check your USD portfolio value and spot unpriced airdrop spam tokens.",
  },
  {
    tab: "dca" as const,
    where: "DCA Simulator → Asset & Strategy Controls (highlighted)",
    title: "3. Test Steady Buys With Real History",
    icon: TrendingUp,
    accent: "text-purple-400",
    bg: "bg-purple-500/15 border-purple-500/30",
    body: "Pick an Asset, Amount, Timeframe, and Frequency in the highlighted controls above, then click Simulate Strategy to view real CoinGecko historical performance.",
  },
];

export default function WelcomeTourModal({
  onJumpTab,
  onTourStateChange,
}: {
  onJumpTab: (tab: "token" | "wallet" | "dca") => void;
  onTourStateChange: (activeTab: "token" | "wallet" | "dca" | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const seen = window.localStorage.getItem(STORAGE_KEY);
      if (!seen) {
        setOpen(true);
        onTourStateChange(STEPS[0].tab);
      }
    } catch {
      // Ignore storage restrictions
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function closeTour() {
    setOpen(false);
    setStep(0);
    onTourStateChange(null);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, "1");
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  function goToStep(idx: number) {
    setStep(idx);
    onJumpTab(STEPS[idx].tab);
    onTourStateChange(STEPS[idx].tab);
  }

  const current = STEPS[step];
  const Icon = current.icon;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          goToStep(0);
        }}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-white"
        title="Open 3-step interactive walkthrough"
      >
        <HelpCircle className="h-3.5 w-3.5 text-emerald-400" /> Guide
      </button>

      {open && (
        <div className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-md rounded-2xl border border-emerald-500/50 bg-[#0b1222]/95 p-5 shadow-2xl shadow-emerald-500/20 backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              Interactive Guide · Step {step + 1} / {STEPS.length}
            </span>
            <button
              type="button"
              onClick={closeTour}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-400 transition hover:bg-slate-800 hover:text-white"
            >
              Skip <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-3.5 flex items-start gap-3.5">
            <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${current.bg}`}>
              <Icon className={`h-5 w-5 ${current.accent}`} />
            </div>
            <div>
              <div className={`text-[11px] font-semibold uppercase tracking-wider ${current.accent}`}>
                Look at highlighted area: {current.where}
              </div>
              <h3 className="mt-0.5 text-base font-bold text-white">{current.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{current.body}</p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
            <div className="flex gap-1.5">
              {STEPS.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => goToStep(idx)}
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
                  onClick={() => goToStep(step - 1)}
                  className="rounded-xl border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Back
                </button>
              )}
              {step < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goToStep(step + 1)}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  Next <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={closeTour}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
                >
                  Got It, Start! <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
