"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ArrowRight, ShieldCheck, Cpu, Cable } from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";
import { PackageRecommender } from "@/components/PackageRecommender";
import type { PackagePlan } from "@/lib/types";
import { formatBdt } from "@/lib/constants";
import { useLang } from "@/lib/i18n";

export default function PackagesPage() {
  const { t, lang } = useLang();
  const [packages, setPackages] = useState<PackagePlan[]>([]);
  const [filter, setFilter] = useState<"All" | "Home" | "Corporate">("All");

  useEffect(() => {
    fetch("/api/packages")
      .then((r) => r.json())
      .then((d) => setPackages(d.packages || []))
      .catch(() => {});
  }, []);

  const filtered = packages.filter((p) => (filter === "All" ? true : p.type === filter));

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fc]">
      <PublicNavbar />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-12 sm:px-6 space-y-14">
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#d96b00]">
            {t("Home & Corporate Broadband", "হোম ও কর্পোরেট ব্রডব্যান্ড")}
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1e242b]">
            {t("Simple, High-Speed Fiber Plans", "সহজ ও দ্রুতগতির ফাইবার প্যাকেজ")}
          </h1>
          <p className="text-slate-600 text-base">
            {t(
              "All plans come with unlimited data, zero hidden FUP caps, BDIX & YouTube cache peering, and fast local fiber support.",
              "প্রতিটি প্যাকেজেই রয়েছে আনলিমিটেড ডেটা, BDIX ও YouTube ক্যাশ এবং দ্রুত লোকাল ফাইবার সাপোর্ট।"
            )}
          </p>
          <div className="pt-3 flex justify-center">
            <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-sm">
              {(["All", "Home", "Corporate"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-lg px-5 py-2 text-xs font-bold transition cursor-pointer ${
                    filter === tab ? "bg-[#f5820d] text-white" : "text-slate-600 hover:text-[#1e242b]"
                  }`}
                >
                  {tab === "All" ? t("All Plans", "সব প্যাকেজ") : tab === "Home" ? t("Home Fiber", "হোম ফাইবার") : t("Corporate / Studio", "কর্পোরেট / স্টুডিও")}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {filtered.map((pkg) => (
            <div
              key={pkg.id}
              className={`card-elevated relative flex flex-col rounded-3xl p-6 border ${
                pkg.popular
                  ? "ul-featured-card bg-gradient-to-b from-orange-50/90 to-white text-[#1e242b] border-2 border-[#f5820d] shadow-xl shadow-orange-500/10"
                  : "bg-white text-[#1e242b] border-slate-200"
              }`}
            >
              {pkg.popular ? (
                <span className="absolute -top-3 left-6 rounded-full bg-[#f5820d] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white">
                  {t("Best Value", "সেরা ভ্যালু")}
                </span>
              ) : null}
              <span className="text-[11px] font-bold uppercase text-[#d96b00]">
                {pkg.type} · {pkg.name}
              </span>
              <h2 className="mt-2 text-xl font-extrabold text-[#1e242b]">{pkg.displayName}</h2>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-[#f5820d]">{pkg.speedMbps}</span>
                <span className="text-sm font-bold text-slate-500">Mbps</span>
              </div>
              <div className="mt-2 pb-4 border-b border-slate-200 flex items-baseline justify-between">
                <div>
                  <span className="text-2xl font-extrabold text-[#1e242b]">{formatBdt(pkg.monthlyPrice)}</span>
                  <span className="text-xs text-slate-500"> /mo</span>
                </div>
                <span className={`text-[11px] font-bold ${pkg.otcFee === 0 ? "text-emerald-600" : "text-slate-500"}`}>
                  {pkg.otcFee === 0 ? "Free Setup" : `OTC ${formatBdt(pkg.otcFee)}`}
                </span>
              </div>
              <ul className="mt-4 space-y-2.5 flex-1">
                {(lang === "bn" ? pkg.featuresBn : pkg.features).map((f) => (
                  <li key={f} className="flex items-start gap-2 text-xs">
                    <Check className="h-4 w-4 text-[#f5820d] shrink-0 mt-0.5" />
                    <span className="text-slate-600">{f}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={`/new-connection?pkg=${pkg.id}`}
                className={`mt-6 flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition ${
                  pkg.popular ? "bg-[#f5820d] text-white hover:bg-[#d96b00]" : "bg-[#1e242b] text-white hover:bg-[#f5820d]"
                }`}
              >
                {t("Order Now", "সংযোগের আবেদন করুন")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ))}
        </div>

        {/* Comparison Table */}
        <div className="rounded-3xl bg-white border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100">
            <h2 className="text-xl font-extrabold text-[#1e242b]">
              {t("Side-by-Side Comparison", "প্যাকেজ তুলনা")}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Package</th>
                  <th className="px-6 py-3.5">Bandwidth</th>
                  <th className="px-6 py-3.5">BDIX / Cache</th>
                  <th className="px-6 py-3.5">Monthly Rate</th>
                  <th className="px-6 py-3.5">Installation (OTC)</th>
                  <th className="px-6 py-3.5">Static IP</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {packages.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4">
                      <p className="font-extrabold text-[#1e242b]">{pkg.displayName}</p>
                      <p className="text-xs text-slate-500">{pkg.name}</p>
                    </td>
                    <td className="px-6 py-4 font-bold text-[#f5820d]">{pkg.speedMbps} Mbps</td>
                    <td className="px-6 py-4 font-semibold text-emerald-700">Up to {pkg.bdixSpeedMbps} Mbps</td>
                    <td className="px-6 py-4 font-extrabold">{formatBdt(pkg.monthlyPrice)}</td>
                    <td className="px-6 py-4">{pkg.otcFee === 0 ? <span className="text-emerald-600 font-bold">FREE</span> : formatBdt(pkg.otcFee)}</td>
                    <td className="px-6 py-4">{pkg.staticIpAvailable ? "Optional Add-on" : "Shared NAT"}</td>
                    <td className="px-6 py-4 text-right">
                      <Link href={`/new-connection?pkg=${pkg.id}`} className="font-bold text-[#d96b00] hover:underline">
                        Select →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Add-on info */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { icon: Cable, title: "Cable Options", desc: "Fiber Optic (FTTH), Cat 6, or Cat 5 depending on building wiring and distance from TJ box." },
            { icon: Cpu, title: "Static / Real IP", desc: "Available on 50 Mbps & 80 Mbps plans for CCTV, remote servers, VPNs, and corporate offices." },
            { icon: ShieldCheck, title: "Zero Surprise Bills", desc: "Clear monthly billing cycles (1st–28th) with SMS expiry alerts before disconnection." },
          ].map((info) => {
            const Icon = info.icon;
            return (
              <div key={info.title} className="rounded-2xl bg-white border border-slate-200 p-6">
                <Icon className="h-6 w-6 text-[#f5820d] mb-3" />
                <h3 className="font-extrabold text-[#1e242b]">{info.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{info.desc}</p>
              </div>
            );
          })}
        </div>

        <PackageRecommender packages={packages} />
      </main>

      <PublicFooter />
    </div>
  );
}
