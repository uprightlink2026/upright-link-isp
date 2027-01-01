"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, Search, CheckCircle2, Clock, Server, Wifi, ArrowRight } from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";
import { SpeedTestWidget } from "@/components/SpeedTestWidget";
import type { CoverageZone } from "@/lib/types";
import { useLang } from "@/lib/i18n";

export default function CoveragePage() {
  const { t, lang } = useLang();
  const [zones, setZones] = useState<CoverageZone[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => setZones(d.zones || []))
      .catch(() => {});
  }, []);

  const filtered = zones.filter((z) =>
    `${z.name} ${z.nameBn} ${z.landmarks}`.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fc]">
      <PublicNavbar />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-12 sm:px-6 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-700">
              <MapPin className="h-3.5 w-3.5" />
              {t("Upright Link Fiber Network", "আপরাইট লিংক ফাইবার নেটওয়ার্ক")}
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-[#1e242b] tracking-tight">
              {t("Coverage Checker & Speed Test", "কাভারেজ যাচাই ও স্পিড টেস্ট")}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {t(
                "Check instant FTTH availability in your neighborhood, inspect BDIX/GGC peering specs, and test your connection latency directly.",
                "আপনার এলাকায় ফাইবার সংযোগের সুবিধা আছে কি না দেখুন এবং পিং ও স্পিড টেস্ট চালান।"
              )}
            </p>
            <div className="grid grid-cols-3 gap-3 pt-2">
              {[
                { icon: Server, label: "POP Nodes", val: "Upright Link" },
                { icon: Wifi, label: "BDIX Peering", val: "150 Mbps" },
                { icon: CheckCircle2, label: "Live Zones", val: `${zones.filter((z) => z.availability === "Live Fiber").length}` },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.label} className="rounded-2xl bg-white border border-slate-200 p-3.5">
                    <Icon className="h-4 w-4 text-[#f5820d] mb-1.5" />
                    <p className="text-xs text-slate-500">{s.label}</p>
                    <p className="text-sm font-extrabold text-[#1e242b]">{s.val}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6">
            <SpeedTestWidget />
          </div>
        </div>

        {/* Zones Search & Grid */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-2xl font-extrabold text-[#1e242b]">
              {t("Active & Expanding Coverage Zones", "সক্রিয় ও সম্প্রসারণাধীন এলাকাসমূহ")}
            </h2>
            <div className="relative w-full sm:w-80">
              <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("Search area or landmark...", "এলাকা বা ল্যান্ডমার্ক খুঁজুন...")}
                className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[#f5820d]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filtered.map((z) => (
              <div key={z.id} className="card-elevated rounded-2xl bg-white border border-slate-200 p-5 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      z.availability === "Live Fiber"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {z.availability === "Live Fiber" ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {z.availability}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">{z.activeClients} users</span>
                </div>
                <h3 className="mt-3 text-base font-extrabold text-[#1e242b]">
                  {lang === "bn" ? z.nameBn : z.name}
                </h3>
                <p className="mt-1 text-xs text-slate-500 flex-1">{z.landmarks}</p>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">Install: <strong className="text-slate-800">{z.installTime}</strong></span>
                  <Link
                    href={`/new-connection?zone=${encodeURIComponent(z.name)}`}
                    className="font-bold text-[#d96b00] hover:underline inline-flex items-center gap-1"
                  >
                    Request <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
