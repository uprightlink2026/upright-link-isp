"use client";

import React from "react";
import type { MonthlyGrowthPoint } from "@/lib/types";
import { formatBdt } from "@/lib/constants";

interface StatusSegment {
  label: string;
  count: number;
  color: string;
}

export function CustomerStatusDonut({
  total,
  segments,
}: {
  total: number;
  segments: StatusSegment[];
}) {
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = Math.max(1, total);

  let cumulative = 0;
  const arcs = segments.map((seg) => {
    const frac = seg.count / safeTotal;
    const length = frac * circumference;
    const offset = -cumulative * circumference;
    cumulative += frac;
    return { ...seg, length, offset, pct: ((seg.count / safeTotal) * 100).toFixed(1) };
  });

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-44 w-44">
        <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="rgba(148,163,184,0.18)"
            strokeWidth="18"
          />
          {arcs.map((arc) =>
            arc.count > 0 ? (
              <circle
                key={arc.label}
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke={arc.color}
                strokeWidth="18"
                strokeDasharray={`${arc.length} ${circumference}`}
                strokeDashoffset={arc.offset}
                className="transition-all duration-500"
              />
            ) : null
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold tracking-tight">{total}</span>
          <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">
            Customers
          </span>
        </div>
      </div>

      <div className="mt-4 w-full space-y-2">
        {arcs.map((seg) => (
          <div key={seg.label} className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-2 font-medium opacity-85">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: seg.color }}
              />
              {seg.label}
            </span>
            <span className="flex items-center gap-3 tabular-nums">
              <span className="font-bold">{seg.count}</span>
              <span className="w-10 text-right opacity-60">{seg.pct}%</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BillingProgressRing({
  billed,
  collected,
  due,
  percent,
}: {
  billed: number;
  collected: number;
  due: number;
  percent: number;
}) {
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference * (1 - clamped / 100);
  const duePct = billed > 0 ? Math.min(100, (due / billed) * 100) : 0;

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-44 w-44">
        <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="rgba(148,163,184,0.18)"
            strokeWidth="15"
          />
          <circle
            cx="75"
            cy="75"
            r={radius}
            fill="none"
            stroke="#10b981"
            strokeWidth="15"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className="transition-all duration-300"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold tracking-tight">{clamped}%</span>
          <span className="text-[10px] font-bold uppercase tracking-widest opacity-60">
            Collected
          </span>
        </div>
      </div>

      <div className="mt-4 w-full space-y-3 text-xs">
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="flex items-center gap-1.5 font-medium opacity-80">
              <span className="h-2 w-2 rounded-full bg-indigo-500" /> Bill Amount
            </span>
            <span className="font-bold tabular-nums">{formatBdt(billed)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-200/60 overflow-hidden">
            <div className="h-full rounded-full bg-indigo-500" style={{ width: "100%" }} />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="flex items-center gap-1.5 font-medium opacity-80">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Collected
            </span>
            <span className="font-bold tabular-nums">{formatBdt(collected)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-200/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
              style={{ width: `${clamped}%` }}
            />
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="flex items-center gap-1.5 font-medium opacity-80">
              <span className="h-2 w-2 rounded-full bg-rose-500" /> Due
            </span>
            <span className="font-bold tabular-nums">{formatBdt(due)}</span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-200/60 overflow-hidden">
            <div
              className="h-full rounded-full bg-rose-500 transition-all duration-500"
              style={{ width: `${duePct}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ClientGrowthBarChart({ data }: { data: MonthlyGrowthPoint[] }) {
  const maxVal = Math.max(1, ...data.map((d) => d.activeClients));

  return (
    <div className="flex h-56 items-end justify-between gap-2 sm:gap-4 pt-8 px-1">
      {data.map((item) => {
        const heightPct = Math.max(14, (item.activeClients / maxVal) * 100);
        return (
          <div key={item.month} className="group flex flex-1 flex-col items-center h-full justify-end">
            <div className="mb-1.5 text-center">
              {item.delta !== 0 ? (
                <div
                  className={`text-[10px] font-bold ${
                    item.delta > 0 ? "text-emerald-500" : "text-rose-500"
                  }`}
                >
                  {item.delta > 0 ? `▲ ${item.delta}` : `▼ ${Math.abs(item.delta)}`}
                </div>
              ) : null}
              <div className="text-xs font-extrabold tabular-nums">{item.activeClients}</div>
            </div>
            <div
              className="w-full max-w-[44px] rounded-t-lg transition-all duration-500 group-hover:opacity-90"
              style={{ height: `${heightPct}%`, backgroundColor: item.color }}
              title={`${item.month}: ${item.activeClients} active`}
            />
            <span className="mt-2 text-[10px] font-semibold opacity-65 text-center leading-tight">
              {item.month.replace(" ", "\n").split("\n")[0]}
              <br />
              {item.month.split(" ")[1]}
            </span>
          </div>
        );
      })}
    </div>
  );
}
