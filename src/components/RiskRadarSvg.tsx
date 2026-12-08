"use client";

import React from "react";

interface AxisPoint {
  label: string;
  value: number; // 0..100
}

export default function RiskRadarSvg({ axes }: { axes: AxisPoint[] }) {
  const size = 220;
  const cx = size / 2;
  const cy = size / 2;
  const radius = 74;
  const n = axes.length;

  const angleFor = (idx: number) => -Math.PI / 2 + (idx * 2 * Math.PI) / n;

  const pointAt = (idx: number, pct: number) => {
    const a = angleFor(idx);
    const r = (Math.max(5, Math.min(100, pct)) / 100) * radius;
    return {
      x: cx + r * Math.cos(a),
      y: cy + r * Math.sin(a),
    };
  };

  const rings = [25, 50, 75, 100];
  const dataPoints = axes.map((ax, i) => pointAt(i, ax.value));
  const polygonPath = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="flex flex-col items-center">
      <svg viewBox={`0 0 ${size} ${size}`} className="h-52 w-52 overflow-visible">
        {/* Concentric pentagon rings */}
        {rings.map((ring) => {
          const pts = axes
            .map((_, i) => {
              const p = pointAt(i, ring);
              return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            })
            .join(" ");
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke="rgba(51,65,85,0.6)"
              strokeWidth="1"
              strokeDasharray={ring === 100 ? undefined : "2 2"}
            />
          );
        })}

        {/* Axis spokes */}
        {axes.map((_, i) => {
          const outer = pointAt(i, 100);
          return (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="rgba(51,65,85,0.6)"
              strokeWidth="1"
            />
          );
        })}

        {/* Data polygon */}
        <polygon
          points={polygonPath}
          fill="rgba(16, 185, 129, 0.22)"
          stroke="#34d399"
          strokeWidth="2"
          className="transition-all duration-700 ease-out"
        />

        {/* Vertex dots */}
        {dataPoints.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r="3.5"
            fill="#34d399"
            stroke="#022c22"
            strokeWidth="1.5"
          />
        ))}

        {/* Labels */}
        {axes.map((ax, i) => {
          const a = angleFor(i);
          const lx = cx + (radius + 22) * Math.cos(a);
          const ly = cy + (radius + 20) * Math.sin(a);
          return (
            <text
              key={ax.label}
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="middle"
              className="fill-slate-300 text-[9px] font-semibold"
            >
              {ax.label} ({ax.value})
            </text>
          );
        })}
      </svg>
    </div>
  );
}
