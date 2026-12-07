"use client";

import React, { useEffect, useState } from "react";
import { TrendingUp } from "lucide-react";

interface DcaResponse {
  coin: { id: string; symbol: string; name: string };
  days: number;
  intervalDays: number;
  amountPerBuy: number;
  buysCount: number;
  totalInvested: number;
  totalUnits: number;
  avgBuyPrice: number;
  latestPrice: number;
  currentValue: number;
  profitUsd: number;
  roiPercent: number;
  points: Array<{
    date: string;
    price: number;
    invested: number;
    portfolioValue: number;
  }>;
  error?: string;
}

const COINS = [
  { id: "solana", label: "Solana (SOL)" },
  { id: "jupiter-exchange-solana", label: "Jupiter (JUP)" },
  { id: "bonk", label: "Bonk (BONK)" },
  { id: "pyth-network", label: "Pyth (PYTH)" },
  { id: "bitcoin", label: "Bitcoin (BTC)" },
];

function DcaChart({ points }: { points: DcaResponse["points"] }) {
  if (points.length < 2) return null;
  const w = 640;
  const h = 210;
  const maxVal = Math.max(...points.flatMap((p) => [p.invested, p.portfolioValue]), 1);

  const toCoords = (selector: (p: DcaResponse["points"][number]) => number) =>
    points
      .map((p, i) => {
        const x = (i / (points.length - 1)) * (w - 20) + 10;
        const y = h - 18 - (selector(p) / maxVal) * (h - 36);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-56 w-full">
      <line x1="10" y1={h - 18} x2={w - 10} y2={h - 18} stroke="#1e293b" strokeWidth="1" />
      <polyline
        fill="none"
        stroke="#64748b"
        strokeDasharray="5 5"
        strokeWidth="2"
        points={toCoords((p) => p.invested)}
      />
      <polyline
        fill="none"
        stroke="#34d399"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={toCoords((p) => p.portfolioValue)}
      />
    </svg>
  );
}

export default function DcaSimulatorPanel() {
  const [coinId, setCoinId] = useState("solana");
  const [amount, setAmount] = useState(25);
  const [days, setDays] = useState(90);
  const [intervalDays, setIntervalDays] = useState(7);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<DcaResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function runSimulation() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/dca?coinId=${encodeURIComponent(coinId)}&amount=${amount}&days=${days}&intervalDays=${intervalDays}`
      );
      const json = (await res.json()) as DcaResponse;
      if (!res.ok) {
        setError(json.error || "Failed to load CoinGecko historical data.");
        setData(null);
      } else {
        setData(json);
      }
    } catch {
      setError("Network error while fetching historical prices.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    runSimulation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-6">
      <div id="tour-target-dca" className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 shadow-xl">
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-white">Beginner DCA Simulator (Real CoinGecko History)</h2>
          <p className="text-sm text-slate-400">
            See what steady recurring buys would have produced using actual historical CoinGecko market prices—no guesswork.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs text-slate-400">Asset</label>
            <select
              value={coinId}
              onChange={(e) => setCoinId(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
            >
              {COINS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Amount per Buy ($)</label>
            <input
              type="number"
              min={1}
              max={10000}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value) || 25)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Timeframe</label>
            <select
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
            >
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
              <option value={180}>Last 180 Days</option>
              <option value={365}>Last 1 Year</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs text-slate-400">Frequency</label>
            <select
              value={intervalDays}
              onChange={(e) => setIntervalDays(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
            >
              <option value={1}>Daily</option>
              <option value={7}>Weekly</option>
              <option value={14}>Bi-weekly</option>
              <option value={30}>Monthly</option>
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={runSimulation}
          disabled={loading}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
        >
          <TrendingUp className="h-4 w-4" /> {loading ? "Calculating..." : "Simulate Strategy"}
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {data && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Total Invested ({data.buysCount} buys)</div>
              <div className="mt-1 text-2xl font-bold text-white">${data.totalInvested.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Current Portfolio Value</div>
              <div className="mt-1 text-2xl font-bold text-emerald-300">
                ${data.currentValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Net Return</div>
              <div
                className={`mt-1 text-2xl font-bold ${
                  data.profitUsd >= 0 ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {data.profitUsd >= 0 ? "+" : "-"}$
                {Math.abs(data.profitUsd).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ({data.roiPercent}%)
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="text-xs text-slate-400">Accumulated {data.coin.symbol}</div>
              <div className="mt-1 text-2xl font-bold text-white">{data.totalUnits}</div>
              <div className="text-xs text-slate-400">Avg buy: ${data.avgBuyPrice}</div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
              <span>Portfolio Value (Green) vs. Total Invested (Dashed)</span>
              <span>Source: CoinGecko Historical Market Chart</span>
            </div>
            <DcaChart points={data.points} />
          </div>
        </div>
      )}
    </div>
  );
}
