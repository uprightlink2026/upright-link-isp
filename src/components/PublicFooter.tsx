"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Phone, Mail, MapPin, ShieldCheck, ArrowUpRight, Smartphone, Download } from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import { useLang } from "@/lib/i18n";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const PAYMENTS = [
  { name: "bKash", color: "bg-[#E2136E]" },
  { name: "Nagad", color: "bg-[#F7941D]" },
  { name: "Rocket", color: "bg-[#8C3494]" },
  { name: "Upay", color: "bg-[#00529B]" },
  { name: "TallyPay QR", color: "bg-[#E11D48]" },
  { name: "SSLCommerz", color: "bg-[#2563EB]" },
];

export function PublicFooter() {
  const { t } = useLang();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installTip, setInstallTip] = useState("");

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallPwa = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      setDeferredPrompt(null);
      return;
    }
    setInstallTip(
      t(
        'Open in Chrome/Safari menu and tap "Install App" or "Add to Home Screen".',
        'ব্রাউজার মেনু থেকে "Install App" অথবা "Add to Home Screen" ট্যাপ করুন।'
      )
    );
    window.setTimeout(() => setInstallTip(""), 6000);
  };

  return (
    <footer className="bg-white border-t border-slate-200 text-slate-600 mt-20">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <BrandLogo variant="light" subtitle={t("Your Fiber ISP Partner", "আপনার ফাইবার আইএসপি")} />
            <p className="text-sm leading-relaxed text-slate-600">
              {t(
                "High-speed FTTH broadband internet with BDIX/GGC cache, low-ping routing, transparent pricing, and fast local support powered by Upright Link.",
                "BDIX ও GGC ক্যাশ, লো-পিং রাউটিং, স্বচ্ছ মূল্য এবং দ্রুত লোকাল সাপোর্টসহ নির্ভরযোগ্য FTTH ফাইবার ব্রডব্যান্ড ইন্টারনেট।"
              )}
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-semibold text-emerald-700">
              <ShieldCheck className="h-4 w-4" />
              {t("BTRC Compliant ISP Operations", "BTRC নীতিমালা অনুসরণকৃত")}
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e242b] mb-4">
              {t("Customer Services", "কাস্টমার সেবা")}
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/packages" className="hover:text-[#f5820d] transition">
                  {t("Broadband Packages", "ব্রডব্যান্ড প্যাকেজ")}
                </Link>
              </li>
              <li>
                <Link href="/new-connection" className="hover:text-[#f5820d] transition">
                  {t("New Connection Request", "নতুন সংযোগের আবেদন")}
                </Link>
              </li>
              <li>
                <Link href="/quick-pay" className="hover:text-[#f5820d] transition">
                  {t("Quick Online Bill Pay", "কুইক অনলাইন বিল পে")}
                </Link>
              </li>
              <li>
                <Link href="/portal" className="hover:text-[#f5820d] transition">
                  {t("Customer Self-Care Portal", "কাস্টমার সেলফ-কেয়ার পোর্টাল")}
                </Link>
              </li>
              <li>
                <Link href="/coverage" className="hover:text-[#f5820d] transition">
                  {t("Coverage & Speed Test", "কাভারেজ ও স্পিড টেস্ট")}
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-[#f5820d] transition">
                  {t("Support Ticket & FAQ", "সাপোর্ট টিকেট ও FAQ")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e242b] mb-4">
              {t("Contact Upright Link", "যোগাযোগ")}
            </h3>
            <ul className="space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <Phone className="h-4 w-4 text-[#f5820d] mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold text-[#1e242b]">01353-046060</div>
                  <div className="text-xs text-slate-500">POP Desk: 01684246143</div>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="h-4 w-4 text-[#f5820d] mt-0.5 shrink-0" />
                <a href="mailto:Uprightlink400@gmail.com" className="hover:text-[#d96b00] transition break-all">
                  Uprightlink400@gmail.com
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-[#f5820d] mt-0.5 shrink-0" />
                <span>
                  {t(
                    "Upright Link POP Center, Main Road, Dhaka Division",
                    "আপরাইট লিংক POP সেন্টার, মেইন রোড, ঢাকা বিভাগ"
                  )}
                </span>
              </li>
            </ul>
          </div>

          {/* Payments & Admin */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#1e242b] mb-4">
              {t("Accepted Payments", "পেমেন্ট মাধ্যম")}
            </h3>
            <div className="flex flex-wrap gap-2 mb-5">
              {PAYMENTS.map((p) => (
                <span
                  key={p.name}
                  className={`${p.color} rounded-lg px-2.5 py-1 text-[11px] font-bold text-white shadow-sm`}
                >
                  {p.name}
                </span>
              ))}
            </div>
            <div className="space-y-2.5">
              <Link
                href="/admin"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-orange-50 border border-orange-200 px-4 py-2.5 text-xs font-bold text-[#1e242b] hover:bg-orange-100 hover:text-[#d96b00] transition"
              >
                {t("Admin Login", "অ্যাডমিন লগইন")}
                <ArrowUpRight className="h-3.5 w-3.5 text-[#f5820d]" />
              </Link>
              <a
                href="/Upright-Link.apk"
                download="Upright-Link.apk"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#f5820d] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#d96b00] transition"
              >
                <Download className="h-3.5 w-3.5" />
                {t("Download Android APK", "অ্যান্ড্রয়েড অ্যাপ (APK)")}
              </a>
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-[#1e242b] hover:border-orange-300 transition cursor-pointer"
              >
                <Smartphone className="h-3.5 w-3.5 text-emerald-600" />
                {t("Install Web App (PWA)", "ওয়েব অ্যাপ ইনস্টল (PWA)")}
              </button>
              {installTip ? (
                <p className="text-[11px] leading-snug text-[#d96b00]">{installTip}</p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>© 2027 Upright Link. {t("All rights reserved.", "সর্বস্বত্ব সংরক্ষিত।")}</p>
          <div className="flex items-center gap-5">
            <Link href="/privacy-policy" className="hover:text-[#d96b00] transition">
              {t("Privacy Policy", "প্রাইভেসি পলিসি")}
            </Link>
            <Link href="/support" className="hover:text-[#d96b00] transition">
              {t("Service SLA", "সার্ভিস SLA")}
            </Link>
            <span className="text-slate-400">Demo Sandbox · Safe Sample Data</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
