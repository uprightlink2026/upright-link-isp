"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  Globe,
  ShieldCheck,
  UserCircle2,
  Zap,
  Phone,
  MessageCircle,
  Sun,
  Moon,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useLang } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

const NAV_LINKS = [
  { href: "/", en: "Home", bn: "হোম" },
  { href: "/packages", en: "Packages", bn: "প্যাকেজ" },
  { href: "/quick-pay", en: "Quick Pay", bn: "কুইক পে" },
  { href: "/coverage", en: "Coverage", bn: "কাভারেজ" },
  { href: "/support", en: "Support", bn: "সাপোর্ট" },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const { lang, toggleLang, t } = useLang();
  const { theme, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Top announcement bar (Light Mode default) */}
      <div className="bg-orange-50/90 border-b border-orange-200/80 text-[#1e242b] text-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-500 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              {t("Network Status: 99.8% Uptime", "নেটওয়ার্ক স্ট্যাটাস: ৯৯.৮% আপটাইম")}
            </span>
            <span className="hidden md:inline text-slate-600 font-medium">
              {t(
                "Free standard fiber installation on 50 & 80 Mbps plans",
                "৫০ ও ৮০ Mbps প্যাকেজে ফ্রি ফাইবার সেটআপ"
              )}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="tel:01353046060"
              className="inline-flex items-center gap-1 font-bold text-[#d96b00] hover:text-[#f5820d] transition"
            >
              <Phone className="h-3.5 w-3.5" />
              01353-046060
            </a>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 rounded-full bg-white border border-orange-200 px-2.5 py-0.5 text-[11px] font-bold text-[#1e242b] shadow-sm hover:border-[#f5820d] hover:text-[#d96b00] transition"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#f5820d]" />
              {t("Admin Login", "অ্যাডমিন লগইন")}
            </Link>
          </div>
        </div>
      </div>

      {/* Main sticky navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="shrink-0">
            <BrandLogo subtitle={t("Fiber Broadband ISP", "ফাইবার ব্রডব্যান্ড")} />
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                    active
                      ? "bg-orange-50 text-[#d96b00]"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[#1e242b]"
                  }`}
                >
                  {t(item.en, item.bn)}
                </Link>
              );
            })}
          </nav>

          <div className="hidden lg:flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-orange-300 hover:text-[#d96b00] transition cursor-pointer"
              aria-label="Toggle theme"
              title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
            >
              {theme === "light" ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-[#f5820d]" />
                  <span>{t("Dark", "ডার্ক")}</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-[#f5820d]" />
                  <span>{t("Light", "লাইট")}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-orange-300 hover:text-[#d96b00] transition cursor-pointer"
              aria-label="Toggle language"
            >
              <Globe className="h-3.5 w-3.5 text-[#f5820d]" />
              {lang === "en" ? "বাংলা" : "EN"}
            </button>
            <Link
              href="/portal"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-[#1e242b] hover:border-slate-300 hover:bg-slate-50 transition"
            >
              <UserCircle2 className="h-4 w-4 text-slate-500" />
              {t("Portal", "পোর্টাল")}
            </Link>
            <Link
              href="/new-connection"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5820d] px-4 py-2 text-sm font-bold text-white shadow-sm shadow-orange-500/25 hover:bg-[#d96b00] transition"
            >
              <Zap className="h-4 w-4" />
              {t("Get Connected", "সংযোগ নিন")}
            </Link>
          </div>

          {/* Mobile controls */}
          <div className="flex lg:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-[#f5820d]"
              aria-label="Toggle theme"
              title={theme === "light" ? "Dark Mode" : "Light Mode"}
            >
              {theme === "light" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-700"
            >
              {lang === "en" ? "বাং" : "EN"}
            </button>
            <button
              type="button"
              onClick={() => setOpen((s) => !s)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700"
              aria-label="Toggle menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {open ? (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 shadow-lg">
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => {
                const active =
                  item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className={`rounded-xl px-4 py-2.5 text-sm font-semibold ${
                      active ? "bg-orange-50 text-[#d96b00]" : "text-slate-700"
                    }`}
                  >
                    {t(item.en, item.bn)}
                  </Link>
                );
              })}
              <div className="mt-3 grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
                <Link
                  href="/portal"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-800"
                >
                  <UserCircle2 className="h-4 w-4" />
                  {t("Portal", "পোর্টাল")}
                </Link>
                <Link
                  href="/new-connection"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-center gap-1.5 rounded-xl bg-[#f5820d] py-2.5 text-sm font-bold text-white"
                >
                  <Zap className="h-4 w-4" />
                  {t("Connect", "সংযোগ নিন")}
                </Link>
              </div>
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="mt-2 flex items-center justify-center gap-1.5 rounded-xl bg-[#1e242b] py-2.5 text-xs font-semibold text-white"
              >
                <ShieldCheck className="h-4 w-4 text-[#f5820d]" />
                {t("Admin Login", "অ্যাডমিন লগইন")}
              </Link>
            </div>
          </div>
        ) : null}
      </header>

      {/* Floating WhatsApp & Helpline quick-assist */}
      <div className="fixed bottom-5 right-5 z-30 flex flex-col items-end gap-2.5 no-print">
        <a
          href="https://wa.me/8801353046060?text=Hello%20Upright%20Link%2C%20I%20need%20help%20with%20internet%20service."
          target="_blank"
          rel="noreferrer"
          className="group inline-flex items-center gap-2 rounded-full bg-emerald-500 px-3.5 py-2.5 text-white shadow-lg shadow-emerald-600/30 hover:bg-emerald-600 transition"
          aria-label="WhatsApp Support"
        >
          <MessageCircle className="h-5 w-5" />
          <span className="hidden sm:inline text-xs font-bold">WhatsApp</span>
        </a>
        <a
          href="tel:01353046060"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#f5820d] text-white shadow-lg shadow-orange-500/35 hover:bg-[#d96b00] transition"
          aria-label="Call Upright Link Helpline"
          title="Call 01353-046060"
        >
          <Phone className="h-5 w-5" />
        </a>
      </div>
    </>
  );
}
