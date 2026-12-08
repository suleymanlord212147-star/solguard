"use client";

import React, { useCallback, useEffect, useState } from "react";
import { ArrowLeftRight, ArrowRight, HelpCircle, ShieldCheck, TrendingUp, Wallet, X } from "lucide-react";

const STORAGE_KEY = "solguard_tour_seen_v3";

const STEPS = [
  {
    tab: "token" as const,
    targetId: "tour-target-token",
    title: "1. Token Safety, 5-Axis Radar & Slippage Guard",
    icon: ShieldCheck,
    accent: "text-emerald-400",
    body: "Paste any Solana mint—or pick SOL, JUP, or Trending—to inspect Mint/Freeze authorities, the 5-Axis Safety Radar, Trade Impact Guard ($500–$50K slippage), Watchlist, and Export .txt / Security Badge.",
  },
  {
    tab: "compare" as const,
    targetId: "tour-target-compare",
    title: "2. Head-to-Head Token Compare",
    icon: ArrowLeftRight,
    accent: "text-cyan-400",
    body: "Compare two Solana tokens side-by-side in real time across safety scores, on-chain authorities, DEX liquidity, and 24h volume to spot the safer pick.",
  },
  {
    tab: "wallet" as const,
    targetId: "tour-target-wallet",
    title: "3. Read-Only Wallet Health & Spam Check",
    icon: Wallet,
    accent: "text-teal-400",
    body: "Paste any Solana address (or Connect Phantom) to view verified USD balances and isolate unpriced airdrop spam/dust tokens—zero signing needed.",
  },
  {
    tab: "dca" as const,
    targetId: "tour-target-dca",
    title: "4. Real-Data DCA Simulator",
    icon: TrendingUp,
    accent: "text-purple-400",
    body: "Pick an asset, weekly amount, and timeframe, then click Simulate Strategy to backtest real historical CoinGecko returns and jump to SolPulse or GeckoScout.",
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function TourTriggerButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-white"
      title="Open 4-step spotlight walkthrough"
    >
      <HelpCircle className="h-3.5 w-3.5 text-emerald-400" /> Guide
    </button>
  );
}

export default function WelcomeTourModal({
  open,
  step,
  onClose,
  onStepChange,
}: {
  open: boolean;
  step: number;
  onClose: () => void;
  onStepChange: (nextStep: number, tab: "token" | "compare" | "wallet" | "dca") => void;
}) {
  const [rect, setRect] = useState<TargetRect | null>(null);

  const measure = useCallback(() => {
    if (!open || typeof window === "undefined") return;
    const current = STEPS[step];
    const el = document.getElementById(current.targetId);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    });
  }, [open, step]);

  useEffect(() => {
    if (!open) return;
    const t = setTimeout(measure, 80);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open, step, measure]);

  if (!open) return null;

  const current = STEPS[step];
  const Icon = current.icon;

  // Position tooltip right underneath the spotlighted box (clamped inside viewport)
  const tooltipTop = rect ? Math.min(rect.top + rect.height + 16, window.innerHeight - 230) : 140;
  const tooltipLeft = rect
    ? Math.max(16, Math.min(rect.left + 20, window.innerWidth - 380))
    : 24;

  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      {/* Spotlight cutout frame */}
      {rect ? (
        <div
          className="pointer-events-none fixed rounded-2xl border-2 border-emerald-400 transition-all duration-300"
          style={{
            top: rect.top - 6,
            left: rect.left - 6,
            width: rect.width + 12,
            height: rect.height + 12,
            boxShadow: "0 0 0 9999px rgba(2, 6, 23, 0.72), 0 0 28px rgba(52, 211, 153, 0.35)",
          }}
        />
      ) : (
        <div className="pointer-events-auto fixed inset-0 bg-slate-950/70" />
      )}

      {/* Anchored Coachmark Tooltip Card */}
      <div
        className="pointer-events-auto fixed w-[calc(100vw-2rem)] max-w-sm rounded-2xl border border-emerald-400/60 bg-[#0b1222] p-4 shadow-2xl transition-all duration-300"
        style={{ top: tooltipTop, left: tooltipLeft }}
      >
        <div className="flex items-center justify-between">
          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
            Step {step + 1} / {STEPS.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            Skip <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-3 flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900">
            <Icon className={`h-4 w-4 ${current.accent}`} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{current.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">{current.body}</p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3">
          <div className="flex gap-1.5">
            {STEPS.map((s, idx) => (
              <button
                key={s.targetId}
                type="button"
                onClick={() => onStepChange(idx, s.tab)}
                aria-label={`Step ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  idx === step ? "w-5 bg-emerald-400" : "w-1.5 bg-slate-700"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => onStepChange(step - 1, STEPS[step - 1].tab)}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Back
              </button>
            )}
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => onStepChange(step + 1, STEPS[step + 1].tab)}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                Next <ArrowRight className="h-3 w-3" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
              >
                Done <ArrowRight className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export { STORAGE_KEY as TOUR_STORAGE_KEY, STEPS as TOUR_STEPS };
