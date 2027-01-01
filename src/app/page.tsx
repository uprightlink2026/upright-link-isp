"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Zap,
  ShieldCheck,
  Wifi,
  Headphones,
  CreditCard,
  Check,
  ChevronDown,
  Search,
  Gauge,
  UserCircle2,
  MapPin,
  Smartphone,
  FileCheck2,
  RefreshCw,
  Building2,
  Gamepad2,
  Router,
  Server,
  Wrench,
  Clock,
  ClipboardList,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";
import { PackageRecommender } from "@/components/PackageRecommender";
import { QuickOrderModal } from "@/components/QuickOrderModal";
import type { CoverageZone, PackagePlan } from "@/lib/types";
import { formatBdt } from "@/lib/constants";
import { useLang } from "@/lib/i18n";

const FAQS = [
  {
    qEn: "How fast can Upright Link install a new fiber connection?",
    qBn: "নতুন ফাইবার সংযোগ নিতে কত সময় লাগে?",
    aEn: "In Live Fiber zones (Sector 7, Station Road, Hospital Para), standard installation is completed the same day or within 24 hours after request confirmation.",
    aBn: "লাইভ ফাইবার এলাকায় (সেক্টর ৭, স্টেশন রোড, হাসপাতাল পাড়া) আবেদন নিশ্চিত হওয়ার একই দিনে বা ২৪ ঘণ্টার মধ্যেই সংযোগ দেওয়া হয়।",
  },
  {
    qEn: "How do I pay my monthly internet bill online?",
    qBn: "মাসিক ইন্টারনেট বিল অনলাইনে কীভাবে পরিশোধ করব?",
    aEn: "Go to Quick Pay, enter your UP Customer Code (e.g. UP105) or registered mobile number, and pay via bKash, Nagad, Rocket, Upay, TallyPay QR, or SSLCommerz. Reconnection is instant.",
    aBn: "কুইক পে পেজে গিয়ে আপনার UP কাস্টমার কোড বা নিবন্ধিত মোবাইল নম্বর দিন এবং বিকাশ, নগদ, রকেট, উপায়, ট্যালিপে বা কার্ড দিয়ে পেমেন্ট করুন। পেমেন্টের সাথে সাথেই লাইন সচল হবে।",
  },
  {
    qEn: "Are BDIX, YouTube, and Facebook cache speeds included?",
    qBn: "BDIX, YouTube ও Facebook ক্যাশ স্পিড কি সব প্যাকেজে আছে?",
    aEn: "Yes! Every Upright Link package includes up to 100–150 Mbps BDIX & local cache routing for buffer-free HD/4K streaming and fast local downloads.",
    aBn: "হ্যাঁ! প্রতিটি প্যাকেজে ১০০–১৫০ Mbps পর্যন্ত BDIX ও লোকাল ক্যাশ স্পিড অন্তর্ভুক্ত থাকে।",
  },
  {
    qEn: "What should I do if my ONU shows a red LOS light?",
    qBn: "আমার ONU-তে লাল LOS লাইট জ্বললে কী করব?",
    aEn: "First check if the yellow fiber patch cord is bent or loose. If the red light keeps blinking, submit an Optical LOS ticket from Support or call 01353-046060 for rapid technician dispatch.",
    aBn: "প্রথমে হলুদ ফাইবার তারটি বাঁকা বা ঢিলা হয়ে গেছে কি না দেখুন। তবুও লাল বাতি জ্বললে সাপোর্ট পেজ থেকে টিকেট খুলুন বা 01353-046060 নম্বরে কল করুন।",
  },
];

export default function HomePage() {
  const { t } = useLang();
  const router = useRouter();
  const [packages, setPackages] = useState<PackagePlan[]>([]);
  const [zones, setZones] = useState<CoverageZone[]>([]);
  const [orderPkg, setOrderPkg] = useState<PackagePlan | null>(null);
  const [planFilter, setPlanFilter] = useState<"All" | "Home" | "Corporate">("All");
  const [quickCode, setQuickCode] = useState("");
  const [openFaq, setOpenFaq] = useState<number>(0);

  useEffect(() => {
    Promise.all([
      fetch("/api/packages").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
    ])
      .then(([pkgData, settingsData]) => {
        setPackages(pkgData.packages || []);
        setZones(settingsData.zones || []);
      })
      .catch(() => {});
  }, []);

  const visiblePackages = packages.filter((p) =>
    planFilter === "All" ? true : p.type === planFilter
  );

  const handleQuickPaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickCode.trim();
    router.push(q ? `/quick-pay?q=${encodeURIComponent(q)}` : "/quick-pay");
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fc]">
      <PublicNavbar />

      <main className="flex-1">
        {/* HERO (Light Mode default) */}
        <section className="ul-hero-light relative overflow-hidden bg-gradient-to-br from-white via-orange-50/60 to-[#f6f8fc] text-[#1e242b] border-b border-slate-200/80">
          <div className="pointer-events-none absolute inset-0 bg-dot-grid opacity-30" />
          <div className="pointer-events-none absolute -top-28 right-0 h-[420px] w-[420px] rounded-full bg-[#f5820d]/15 blur-[110px]" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-[320px] w-[320px] rounded-full bg-sky-400/15 blur-[100px]" />

          <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3.5 py-1.5 text-xs font-bold text-[#d96b00]">
                <Zap className="h-3.5 w-3.5" />
                {t("Upright Link · Next-Gen FTTH Broadband", "আপরাইট লিংক · সুপারফাস্ট FTTH ব্রডব্যান্ড")}
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.1] text-[#1e242b]">
                {t("Fast Fiber.", "দ্রুতগতির ফাইবার।")}{" "}
                <span className="text-[#f5820d]">
                  {t("Always Upright.", "সর্বদা সচল সংযোগ।")}
                </span>
              </h1>

              <p className="max-w-xl text-base sm:text-lg text-slate-600 leading-relaxed">
                {t(
                  "Ultra-reliable broadband starting at ৳500/month with 100–150 Mbps BDIX & GGC cache, instant bKash/Nagad self-pay, live customer portal, and 24/7 local fiber support.",
                  "মাসে মাত্র ৫০০ টাকা থেকে শুরু—১০০–১৫০ Mbps BDIX ও GGC ক্যাশ, বিকাশ/নগদে তাৎক্ষণিক বিল পে, নিজস্ব কাস্টমার পোর্টাল ও ২৪/৭ লোকাল টেকনিশিয়ান সাপোর্ট।"
                )}
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  href="/new-connection"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#f5820d] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-500/25 hover:bg-[#d96b00] transition"
                >
                  {t("Get New Connection", "নতুন সংযোগ নিন")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/packages"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-[#1e242b] shadow-sm hover:border-[#f5820d] hover:text-[#d96b00] transition"
                >
                  {t("Explore Packages", "প্যাকেজ দেখুন")}
                </Link>
              </div>

              {/* Trust counters */}
              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-200 max-w-lg">
                <div>
                  <p className="text-2xl font-extrabold text-[#1e242b]">99.8%</p>
                  <p className="text-xs text-slate-500">{t("Fiber Uptime", "নেটওয়ার্ক আপটাইম")}</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-[#f5820d]">150<span className="text-sm">Mbps</span></p>
                  <p className="text-xs text-slate-500">{t("Max BDIX / Cache", "BDIX / ক্যাশ স্পিড")}</p>
                </div>
                <div>
                  <p className="text-2xl font-extrabold text-emerald-600">24/7</p>
                  <p className="text-xs text-slate-500">{t("Local Support", "লোকাল সাপোর্ট")}</p>
                </div>
              </div>
            </div>

            {/* Hero Right: Instant Quick Pay & Portal Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-white p-6 sm:p-8 text-[#1e242b] shadow-2xl border border-slate-200">
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="flex items-center gap-3">
                    <img
                      src="/images/upright-link-logo.jpg"
                      alt="Upright Link"
                      className="h-11 w-11 rounded-xl border border-orange-200 object-contain bg-white p-0.5"
                    />
                    <div>
                      <h2 className="text-base font-extrabold">{t("Instant Quick Bill Pay", "দ্রুত অনলাইন বিল পে")}</h2>
                      <p className="text-xs text-slate-500">{t("Auto-reconnect in seconds", "পেমেন্টের পর তাৎক্ষণিক সংযোগ")}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
                    LIVE
                  </span>
                </div>

                <form onSubmit={handleQuickPaySubmit} className="space-y-3">
                  <div className="relative">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={quickCode}
                      onChange={(e) => setQuickCode(e.target.value)}
                      placeholder={t("Enter UP Code, CID or Mobile (e.g. UP105)", "UP কোড, CID বা মোবাইল নম্বর (যেমন UP105)")}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-3 text-sm font-medium outline-none focus:border-[#f5820d] focus:bg-white transition"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#f5820d] py-3 text-sm font-bold text-white shadow-md shadow-orange-500/25 hover:bg-[#d96b00] transition cursor-pointer"
                  >
                    {t("Find Bill & Pay Now", "বিল খুঁজুন ও পরিশোধ করুন")}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="mt-4 flex flex-wrap gap-1.5 items-center text-[11px] text-slate-500">
                  <span className="font-semibold">{t("Try demo:", "ডেমো আইডি:")}</span>
                  {["UP105", "UP102", "UP101"].map((c) => (
                    <Link
                      key={c}
                      href={`/quick-pay?q=${c}`}
                      className="rounded-md bg-orange-50 px-2 py-0.5 font-bold text-[#d96b00] hover:bg-orange-100"
                    >
                      {c}
                    </Link>
                  ))}
                </div>

                <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <Link
                    href="/portal"
                    className="inline-flex items-center gap-1.5 font-bold text-[#1e242b] hover:text-[#d96b00]"
                  >
                    <UserCircle2 className="h-4 w-4 text-[#f5820d]" />
                    {t("Customer Portal", "কাস্টমার পোর্টাল")}
                  </Link>
                  <Link
                    href="/coverage"
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-500 hover:text-[#1e242b]"
                  >
                    <Gauge className="h-4 w-4 text-emerald-500" />
                    {t("Speed Test", "স্পিড টেস্ট")}
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-1.5 text-center text-[10px] font-bold text-white">
                  <span className="rounded-lg bg-[#E2136E] py-1">bKash</span>
                  <span className="rounded-lg bg-[#F7941D] py-1">Nagad</span>
                  <span className="rounded-lg bg-[#8C3494] py-1">Rocket</span>
                  <span className="rounded-lg bg-[#2563EB] py-1">Card/SSL</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Strip */}
        <section className="mx-auto max-w-7xl px-4 -mt-8 sm:px-6 relative z-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Wifi, titleEn: "100% Fiber Optic", titleBn: "১০০% ফাইবার অপটিক", subEn: "End-to-end FTTH stability", subBn: "নিরবচ্ছিন্ন FTTH সংযোগ" },
              { icon: Zap, titleEn: "BDIX & GGC Cache", titleBn: "BDIX ও GGC ক্যাশ", subEn: "100–150 Mbps local bursts", subBn: "১০০–১৫০ Mbps লোকাল স্পিড" },
              { icon: RefreshCw, titleEn: "Instant Auto-Renew", titleBn: "তাৎক্ষণিক রিনিউয়াল", subEn: "Zero wait after online pay", subBn: "অনলাইন পেমেন্টে সাথে সাথেই চালু" },
              { icon: Headphones, titleEn: "24/7 Local Support", titleBn: "২৪/৭ লোকাল সাপোর্ট", subEn: "Helpline 01353-046060", subBn: "হেল্পলাইন 01353-046060" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.titleEn}
                  className="rounded-2xl bg-white p-4 sm:p-5 border border-slate-200 shadow-sm flex items-start gap-3"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-[#f5820d]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#1e242b]">{t(item.titleEn, item.titleBn)}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{t(item.subEn, item.subBn)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Live Packages Grid */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#d96b00] mb-2">
                {t("Transparent Monthly Pricing", "স্বচ্ছ মাসিক মূল্য তালিকা")}
              </span>
              <h2 className="text-3xl font-extrabold tracking-tight text-[#1e242b]">
                {t("Upright Link Fiber Packages", "আপরাইট লিংক ফাইবার প্যাকেজসমূহ")}
              </h2>
            </div>

            <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 w-fit">
              {(["All", "Home", "Corporate"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPlanFilter(tab)}
                  className={`rounded-lg px-4 py-1.5 text-xs font-bold transition cursor-pointer ${
                    planFilter === tab
                      ? "bg-[#f5820d] text-white shadow-sm"
                      : "text-slate-600 hover:text-[#1e242b]"
                  }`}
                >
                  {tab === "All"
                    ? t("All Plans", "সব প্যাকেজ")
                    : tab === "Home"
                    ? t("Home", "হোম")
                    : t("Corporate", "কর্পোরেট")}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {visiblePackages.map((pkg) => (
              <div
                key={pkg.id}
                className={`card-elevated relative flex flex-col rounded-3xl p-6 border ${
                  pkg.popular
                    ? "ul-featured-card bg-gradient-to-b from-orange-50/90 to-white text-[#1e242b] border-2 border-[#f5820d] shadow-xl shadow-orange-500/10"
                    : "bg-white text-[#1e242b] border-slate-200"
                }`}
              >
                {pkg.popular ? (
                  <span className="absolute -top-3 left-6 rounded-full bg-[#f5820d] px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-md">
                    {t("Most Popular", "সবচেয়ে জনপ্রিয়")}
                  </span>
                ) : null}

                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      pkg.popular ? "bg-orange-100 text-[#d96b00]" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {pkg.type}
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-600">
                    BDIX {pkg.bdixSpeedMbps}M
                  </span>
                </div>

                <h3 className="mt-4 text-lg font-extrabold text-[#1e242b]">{pkg.displayName}</h3>
                <p className="text-xs font-medium text-slate-500">
                  {pkg.name}
                </p>

                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold text-[#f5820d]">{pkg.speedMbps}</span>
                  <span className="text-sm font-bold text-slate-500">
                    Mbps
                  </span>
                </div>

                <div className="mt-2 pb-5 border-b border-slate-200 flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold text-[#1e242b]">{formatBdt(pkg.monthlyPrice)}</span>
                  <span className="text-xs text-slate-500">
                    / {t("month", "মাস")}
                  </span>
                </div>

                <ul className="mt-5 space-y-2.5 flex-1">
                  {(t("en", "bn") === "bn" ? pkg.featuresBn : pkg.features).map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs leading-relaxed">
                      <Check className="h-4 w-4 text-[#f5820d] shrink-0 mt-0.5" />
                      <span className="text-slate-600">{f}</span>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => setOrderPkg(pkg)}
                  className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition cursor-pointer ${
                    pkg.popular
                      ? "bg-[#f5820d] text-white hover:bg-[#d96b00] shadow-md shadow-orange-500/20"
                      : "bg-[#1e242b] text-white hover:bg-[#f5820d]"
                  }`}
                >
                  {t("Order This Package", "অর্ডার করুন")}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <Link
                  href="/packages"
                  className="mt-2 text-center text-[11px] font-semibold text-slate-500 hover:underline"
                >
                  {t("Compare full specs →", "বিস্তারিত তুলনা দেখুন →")}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* What Upright Link Provides */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#d96b00] mb-2">
              {t("Complete Broadband Ecosystem", "সম্পূর্ণ ইন্টারনেট সেবা")}
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-[#1e242b]">
              {t("What Upright Link Provides", "আপরাইট লিংক যা যা দিচ্ছে")}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {t(
                "Everything your home, gaming rig, or office needs under one reliable fiber network.",
                "বাসা, গেমিং বা অফিসের জন্য প্রয়োজনীয় প্রতিটি ইন্টারনেট সেবা এক ছাতার নিচে।"
              )}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: Wifi, enTitle: "Home FTTH Fiber", bnTitle: "হোম FTTH ফাইবার", enDesc: "Symmetrical unlimited fiber broadband starting at ৳500/mo with zero FUP.", bnDesc: "মাসে ৫০০ টাকা থেকে শুরু—আনলিমিটেড সিমেট্রিক্যাল ফাইবার ইন্টারনেট।" },
              { icon: Building2, enTitle: "Corporate Dedicated Line", bnTitle: "কর্পোরেট ডেডিকেটেড লাইন", enDesc: "99.8% uptime SLA, priority NOC routing, and custom business packages.", bnDesc: "৯৯.৮% আপটাইম SLA, প্রায়োরিটি রাউটিং ও অফিসের জন্য কাস্টম প্যাকেজ।" },
              { icon: Zap, enTitle: "BDIX, YouTube & GGC Cache", bnTitle: "BDIX, YouTube ও GGC ক্যাশ", enDesc: "Up to 100–150 Mbps local peering for buffer-free HD/4K streaming.", bnDesc: "১০০–১৫০ Mbps পর্যন্ত বাফার-ফ্রি লোকাল ক্যাশ ও স্ট্রিমিং স্পিড।" },
              { icon: Gamepad2, enTitle: "Low-Ping Gaming Route", bnTitle: "লো-পিং গেমিং রাউট", enDesc: "Optimized upstream peering for stable ping and zero evening packet loss.", bnDesc: "স্থিতিশীল পিং ও প্যাকেট লস-মুক্ত অনলাইন গেমিং এক্সপেরিয়েন্স।" },
              { icon: Server, enTitle: "Static / Real IP Support", bnTitle: "স্ট্যাটিক / রিয়েল আইপি", enDesc: "Optional dedicated public IP for CCTV, VPNs, servers, and remote access.", bnDesc: "সিসিটিভি, ভিপিএন ও রিমোট অ্যাক্সেসের জন্য স্ট্যাটিক আইপি সুবিধা।" },
              { icon: Router, enTitle: "Router & Wi-Fi Setup", bnTitle: "রাউটার ও Wi-Fi সেটআপ", enDesc: "Clean indoor wiring, ONU configuration, and 5GHz dual-band optimization.", bnDesc: "সুন্দর ইনডোর কেবলিং, ONU কনফিগারেশন ও ডুয়াল-ব্যান্ড রাউটার টিউনিং।" },
              { icon: Wrench, enTitle: "24/7 Local Fiber Team", bnTitle: "২৪/৭ লোকাল ফাইবার টিম", enDesc: "Fast optical LOS & hardware dispatch directly from our Upright Link POP.", bnDesc: "যেকোনো লাইন বা রাউটার সমস্যায় দ্রুত লোকাল টেকনিশিয়ান সাপোর্ট।" },
              { icon: CreditCard, enTitle: "Instant Digital Billing", bnTitle: "তাৎক্ষণিক ডিজিটাল বিলিং", enDesc: "Pay anytime via bKash, Nagad, Rocket, Upay, TallyPay QR, or SSLCommerz.", bnDesc: "বিকাশ, নগদ, রকেট, উপায়, ট্যালিপে QR ও কার্ডে ২৪ ঘণ্টা বিল পে।" },
            ].map((srv) => {
              const Icon = srv.icon;
              return (
                <div
                  key={srv.enTitle}
                  className="card-elevated rounded-2xl bg-white border border-slate-200 p-5 space-y-2.5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-[#f5820d]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-extrabold text-[#1e242b]">{t(srv.enTitle, srv.bnTitle)}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{t(srv.enDesc, srv.bnDesc)}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* How to Order in 4 Simple Steps */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <div className="rounded-3xl bg-white border border-slate-200 p-6 sm:p-10 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="inline-flex rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-sky-700 mb-2">
                  {t("Simple Onboarding", "সহজ সংযোগ প্রক্রিয়া")}
                </span>
                <h2 className="text-3xl font-extrabold text-[#1e242b]">
                  {t("How to Order in 4 Simple Steps", "৪টি সহজ ধাপে সংযোগ নিন")}
                </h2>
              </div>
              <Link
                href="/new-connection"
                className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-[#f5820d] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#d96b00] transition"
              >
                {t("Start Connection Form", "পূর্ণ আবেদন ফর্ম খুলুন")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                { step: "1", icon: Search, enTitle: "Pick Your Package", bnTitle: "প্যাকেজ পছন্দ করুন", enDesc: "Compare 15, 25, 50, or 80 Mbps plans or use the Smart Plan Finder.", bnDesc: "১৫, ২৫, ৫০ বা ৮০ Mbps প্যাকেজ তুলনা করে পছন্দেরটি বাছাই করুন।" },
                { step: "2", icon: ClipboardList, enTitle: "Click Order & Submit", bnTitle: "অর্ডার করে তথ্য দিন", enDesc: "Click Order This Package, enter name, mobile, zone, and address in 30s.", bnDesc: "অর্ডার বাটনে ক্লিক করে নাম, মোবাইল ও ঠিকানা দিয়ে ট্র্যাকিং কোড নিন।" },
                { step: "3", icon: Clock, enTitle: "Same-Day / 24h Install", bnTitle: "দ্রুত ফাইবার ইনস্টলেশন", enDesc: "Our engineer confirms your slot, pulls FTTH fiber, and tunes your router.", bnDesc: "আমাদের টেকনিশিয়ান ফাইবার টেনে ONU ও রাউটার সম্পূর্ণ সেটআপ করে দেবে।" },
                { step: "4", icon: UserCircle2, enTitle: "Pay & Manage Online", bnTitle: "অনলাইনে বিল ও পোর্টাল", enDesc: "Get your UP customer code for instant bill pay, receipts, and support.", bnDesc: "আপনার UP কোড দিয়ে অনলাইন বিল, রসিদ ও সাপোর্ট নিজেই নিয়ন্ত্রণ করুন।" },
              ].map((st) => {
                const Icon = st.icon;
                return (
                  <div key={st.step} className="rounded-2xl bg-[#f6f8fc] border border-slate-200 p-5 relative">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1e242b] text-white">
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="text-2xl font-extrabold text-orange-300">0{st.step}</span>
                    </div>
                    <h3 className="text-sm font-extrabold text-[#1e242b]">{t(st.enTitle, st.bnTitle)}</h3>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{t(st.enDesc, st.bnDesc)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Smart Package Recommender */}
        <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
          <PackageRecommender packages={packages} />
        </section>

        {/* 3-Step Self-Care & Payment Workflow */}
        <section className="bg-white border-y border-slate-200 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="inline-flex rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 mb-2">
                {t("Zero Hassle Digital ISP", "ডিজিটাল সেলফ-কেয়ার")}
              </span>
              <h2 className="text-3xl font-extrabold text-[#1e242b]">
                {t("Pay & Manage Everything Online", "সবকিছু অনলাইনেই নিয়ন্ত্রণ করুন")}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: "01",
                  icon: Smartphone,
                  enTitle: "Lookup Your UP Code",
                  bnTitle: "UP কোড বা মোবাইল দিন",
                  enDesc: "Enter your Customer Code (like UP105) or registered mobile number to check live due balance & expiry.",
                  bnDesc: "আপনার UP কোড অথবা মোবাইল নম্বর দিয়ে বকেয়া বিল ও মেয়াদ সাথে সাথেই দেখুন।",
                },
                {
                  step: "02",
                  icon: CreditCard,
                  enTitle: "Pay via MFS or Card",
                  bnTitle: "বিকাশ, নগদ বা কার্ডে বিল দিন",
                  enDesc: "Supports bKash, Nagad, Rocket, Upay, TallyPay QR, and SSLCommerz for fast digital checkout.",
                  bnDesc: "বিকাশ, নগদ, রকেট, উপায়, ট্যালিপে কিউআর ও SSLCommerz দিয়ে নিরাপদে বিল দিন।",
                },
                {
                  step: "03",
                  icon: FileCheck2,
                  enTitle: "Instant Receipt & Active Line",
                  bnTitle: "তাৎক্ষণিক রসিদ ও সচল লাইন",
                  enDesc: "Your account renews automatically for 30 days with a printable PDF money receipt and SMS alert.",
                  bnDesc: "পেমেন্টের সাথে সাথে ৩০ দিনের মেয়াদ বেড়ে যাবে এবং প্রিন্টযোগ্য মানি রসিদ পাবেন।",
                },
              ].map((s) => {
                const Icon = s.icon;
                return (
                  <div
                    key={s.step}
                    className="rounded-3xl bg-[#f6f8fc] border border-slate-200 p-7 relative"
                  >
                    <span className="text-4xl font-extrabold text-orange-200">{s.step}</span>
                    <div className="mt-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f5820d] text-white shadow-md shadow-orange-500/25">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 text-lg font-extrabold text-[#1e242b]">{t(s.enTitle, s.bnTitle)}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{t(s.enDesc, s.bnDesc)}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Coverage + Portal Highlight */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-white border border-slate-200 p-8 flex flex-col justify-between shadow-sm">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                <MapPin className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-2xl font-extrabold text-[#1e242b]">
                {t("Check Fiber Coverage & Live Speed", "ফাইবার কাভারেজ ও স্পিড যাচাই করুন")}
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {t(
                  "See which residential & commercial blocks already have same-day FTTH fiber ready, and run our interactive latency & speed test.",
                  "আপনার এলাকায় ফাইবার সংযোগ প্রস্তুত আছে কি না যাচাই করুন এবং আমাদের ইন্টারঅ্যাক্টিভ স্পিড ও পিং টেস্ট চালান।"
                )}
              </p>
            </div>
            <Link
              href="/coverage"
              className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white hover:bg-[#f5820d] transition"
            >
              {t("Check Coverage Map", "কাভারেজ এলাকা দেখুন")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-[#f5820d] to-[#d96b00] p-8 text-white flex flex-col justify-between shadow-lg shadow-orange-500/20">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-2xl font-extrabold">
                {t("Your Personal Self-Care Portal", "আপনার নিজস্ব সেলফ-কেয়ার পোর্টাল")}
              </h3>
              <p className="mt-2 text-sm text-orange-50 leading-relaxed">
                {t(
                  "Track monthly Download/Upload GB usage, download past money receipts, request package upgrades or house shifts, and follow support tokens in real time.",
                  "মাসিক ডাউনলোড/আপলোড ডেটা ব্যবহার, পূর্বের মানি রসিদ, প্যাকেজ পরিবর্তন ও সাপোর্ট টিকেটের লাইভ আপডেট দেখুন এক জায়গায়।"
                )}
              </p>
            </div>
            <Link
              href="/portal"
              className="mt-6 inline-flex w-fit items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#d96b00] hover:bg-orange-50 transition"
            >
              {t("Open Customer Portal", "কাস্টমার পোর্টালে প্রবেশ করুন")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-4xl px-4 pb-12 sm:px-6">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-extrabold text-[#1e242b]">
              {t("Frequently Asked Questions", "সাধারণ জিজ্ঞাসা")}
            </h2>
          </div>
          <div className="space-y-3">
            {FAQS.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <div key={faq.qEn} className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left text-sm sm:text-base font-bold text-[#1e242b] cursor-pointer"
                  >
                    <span>{t(faq.qEn, faq.qBn)}</span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-[#f5820d] transition-transform ${
                        open ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {open ? (
                    <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {t(faq.aEn, faq.aBn)}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <QuickOrderModal pkg={orderPkg} zones={zones} onClose={() => setOrderPkg(null)} />
      <PublicFooter />
    </div>
  );
}
