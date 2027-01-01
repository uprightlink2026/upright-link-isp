"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, Users, Tv, Gamepad2, Briefcase } from "lucide-react";
import type { PackagePlan } from "@/lib/types";
import { formatBdt } from "@/lib/constants";
import { useLang } from "@/lib/i18n";

interface Props {
  packages: PackagePlan[];
}

export function PackageRecommender({ packages }: Props) {
  const { t } = useLang();
  const [devices, setDevices] = useState<"1-3" | "4-6" | "7-10" | "10+">("4-6");
  const [usage, setUsage] = useState<"browse" | "stream" | "gaming" | "office">("stream");

  const recommended = useMemo(() => {
    const sorted = [...packages].sort((a, b) => a.speedMbps - b.speedMbps);
    if (sorted.length === 0) return null;
    if (devices === "10+" || usage === "office") return sorted[sorted.length - 1];
    if (devices === "7-10" || usage === "gaming") {
      return sorted.find((p) => p.speedMbps >= 50) ?? sorted[sorted.length - 1];
    }
    if (devices === "4-6" || usage === "stream") {
      return sorted.find((p) => p.speedMbps >= 25) ?? sorted[0];
    }
    return sorted[0];
  }, [packages, devices, usage]);

  const usageOptions = [
    { key: "browse" as const, icon: Users, en: "Browsing & Study", bn: "ব্রাউজিং ও ক্লাস" },
    { key: "stream" as const, icon: Tv, en: "HD / 4K Streaming", bn: "HD / 4K স্ট্রিমিং" },
    { key: "gaming" as const, icon: Gamepad2, en: "Low-Ping Gaming", bn: "লো-পিং গেমিং" },
    { key: "office" as const, icon: Briefcase, en: "Office & Creators", bn: "অফিস ও ক্রিয়েটর" },
  ];

  return (
    <div className="ul-card-accent rounded-3xl bg-gradient-to-br from-orange-50/90 via-white to-sky-50/70 border border-orange-200/80 p-6 sm:p-10 text-[#1e242b] shadow-sm overflow-hidden relative">
      <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#f5820d]/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl" />

      <div className="relative grid grid-cols-1 gap-8 lg:grid-cols-12 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#d96b00]">
            <Sparkles className="h-3.5 w-3.5" />
            {t("Smart Plan Finder", "স্মার্ট প্যাকেজ ফাইন্ডার")}
          </div>
          <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1e242b]">
            {t("Not sure which speed fits you?", "আপনার জন্য কোন স্পিডটি সেরা?")}
          </h3>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              {t("1. How many devices connect at once?", "১. একসাথে কয়টি ডিভাইস ব্যবহার করবেন?")}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {(["1-3", "4-6", "7-10", "10+"] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDevices(d)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-bold transition cursor-pointer ${
                    devices === d
                      ? "border-[#f5820d] bg-[#f5820d] text-white shadow-md shadow-orange-500/20"
                      : "border-slate-200 bg-white text-slate-700 hover:border-orange-300"
                  }`}
                >
                  {d} {t("devices", "টি")}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              {t("2. What is your primary usage?", "২. প্রধান ব্যবহারের ধরন কী?")}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {usageOptions.map((opt) => {
                const Icon = opt.icon;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setUsage(opt.key)}
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left text-sm font-semibold transition cursor-pointer ${
                      usage === opt.key
                        ? "border-[#f5820d] bg-orange-50 text-[#d96b00]"
                        : "border-slate-200 bg-white text-slate-700 hover:border-orange-300"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#f5820d]" />
                    <span>{t(opt.en, opt.bn)}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Result card */}
        <div className="lg:col-span-5">
          {recommended ? (
            <div className="rounded-2xl bg-white p-6 text-[#1e242b] shadow-xl border border-slate-200">
              <span className="inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-extrabold text-[#d96b00]">
                {t("Recommended For You", "আপনার জন্য সুপারিশকৃত")}
              </span>
              <h4 className="mt-3 text-2xl font-extrabold">{recommended.displayName}</h4>
              <p className="text-xs font-semibold text-slate-500">{recommended.name}</p>
              <div className="mt-4 flex items-baseline gap-1.5">
                <span className="text-4xl font-extrabold text-[#f5820d]">
                  {recommended.speedMbps}
                </span>
                <span className="text-sm font-bold text-slate-500">Mbps</span>
                <span className="ml-auto text-2xl font-extrabold text-[#1e242b]">
                  {formatBdt(recommended.monthlyPrice)}
                  <span className="text-xs font-medium text-slate-500">/{t("mo", "মাস")}</span>
                </span>
              </div>
              <p className="mt-3 text-sm text-slate-600">
                {t(recommended.tagline, recommended.taglineBn)}
              </p>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700">
                <span>BDIX / Cache Speed</span>
                <span className="text-emerald-600 font-extrabold">Up to {recommended.bdixSpeedMbps} Mbps</span>
              </div>
              <Link
                href={`/new-connection?pkg=${recommended.id}`}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#f5820d] py-3 text-sm font-bold text-white shadow-md shadow-orange-500/25 hover:bg-[#d96b00] transition"
              >
                {t("Request This Plan", "এই প্যাকেজটি অর্ডার করুন")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
