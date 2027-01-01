"use client";

import React, { useEffect, useState } from "react";
import { X, CheckCircle2, ArrowRight, Zap, Home, Building2 } from "lucide-react";
import type { ConnectionRequest, CoverageZone, PackagePlan } from "@/lib/types";
import { formatBdt } from "@/lib/constants";
import { useLang } from "@/lib/i18n";

interface QuickOrderModalProps {
  pkg: PackagePlan | null;
  zones: CoverageZone[];
  onClose: () => void;
}

export function QuickOrderModal({ pkg, zones, onClose }: QuickOrderModalProps) {
  const { t } = useLang();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<ConnectionRequest | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    customerType: "Home" as "Home" | "Corporate",
    zone: zones[0]?.name || "Sector 7 Main Road",
    cableType: "Fiber Optic" as "Fiber Optic" | "Cat 6" | "Cat 5",
    address: "",
    preferredSlot: "Morning (10 AM – 1 PM)",
  });

  useEffect(() => {
    if (pkg) {
      setCreated(null);
      setError("");
      setForm((prev) => ({
        ...prev,
        customerType: pkg.type === "Corporate" ? "Corporate" : "Home",
        zone: prev.zone || zones[0]?.name || "Sector 7 Main Road",
      }));
    }
  }, [pkg, zones]);

  if (!pkg) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          packageId: pkg.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit order");
      } else {
        setCreated(data.request);
      }
    } catch {
      setError("Network error while submitting order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Order ${pkg.displayName}`}
    >
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 animate-fade-in-up">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 rounded-full bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          aria-label="Close order modal"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Selected Package Banner */}
        <div className="ul-card-accent bg-gradient-to-br from-orange-50 via-white to-slate-50 border-b border-orange-200/80 p-6 text-[#1e242b]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-[11px] font-bold text-[#d96b00]">
            <Zap className="h-3.5 w-3.5" />
            {t("Quick Package Order", "দ্রুত প্যাকেজ অর্ডার")}
          </span>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl font-extrabold">{pkg.displayName}</h2>
              <p className="text-xs text-slate-500">
                {pkg.name} · {pkg.speedMbps} Mbps Fiber · BDIX {pkg.bdixSpeedMbps} Mbps
              </p>
            </div>
            <div className="text-right pr-6">
              <p className="text-2xl font-extrabold text-[#f5820d]">
                {formatBdt(pkg.monthlyPrice)}
                <span className="text-xs font-medium text-slate-500">/{t("mo", "মাস")}</span>
              </p>
              <p className="text-[11px] font-semibold text-emerald-600">
                {pkg.otcFee === 0 ? t("FREE Setup (OTC ৳0)", "ফ্রি সেটআপ (OTC ৳০)") : `OTC ${formatBdt(pkg.otcFee)}`}
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6">
          {created ? (
            <div className="text-center space-y-4 py-2">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-xl font-extrabold text-[#1e242b]">
                  {t("Order Request Confirmed!", "অর্ডার আবেদন গৃহীত হয়েছে!")}
                </h3>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  {t(
                    "Our Upright Link field team will call you shortly to confirm fiber installation.",
                    "আমাদের আপরাইট লিংক টেকনিশিয়ান টিম খুব শীঘ্রই কল করে সেটআপ সময় নিশ্চিত করবে।"
                  )}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-left text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">{t("Tracking Code", "ট্র্যাকিং কোড")}</span>
                  <span className="font-mono font-extrabold text-[#f5820d]">{created.trackingCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t("Package", "প্যাকেজ")}</span>
                  <span className="font-bold text-slate-800">{created.packageName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">{t("Zone & Slot", "এলাকা ও সময়")}</span>
                  <span className="font-semibold text-slate-800">{created.zone} · {created.preferredSlot}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl bg-[#1e242b] py-3 text-sm font-bold text-white hover:bg-[#f5820d] transition cursor-pointer"
              >
                {t("Done", "ঠিক আছে")}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5">
                {(["Home", "Corporate"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, customerType: type }))}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                      form.customerType === type
                        ? "border-[#f5820d] bg-orange-50 text-[#d96b00]"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    {type === "Home" ? <Home className="h-3.5 w-3.5" /> : <Building2 className="h-3.5 w-3.5" />}
                    {type === "Home" ? t("Home Fiber", "হোম ফাইবার") : t("Corporate / Office", "কর্পোরেট / অফিস")}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {t("Full Name *", "পূর্ণ নাম *")}
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                    placeholder={t("e.g. Tariqul Islam", "যেমন তারিকুল ইসলাম")}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {t("Mobile Number *", "মোবাইল নম্বর *")}
                  </label>
                  <input
                    type="tel"
                    required
                    value={form.phone}
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                    placeholder="017XX-XXXXXX"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {t("Coverage Zone *", "কাভারেজ এলাকা *")}
                  </label>
                  <select
                    value={form.zone}
                    onChange={(e) => setForm((f) => ({ ...f, zone: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
                  >
                    {zones.map((z) => (
                      <option key={z.id} value={z.name}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    {t("Cable Type", "কেবলের ধরন")}
                  </label>
                  <select
                    value={form.cableType}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        cableType: e.target.value as "Fiber Optic" | "Cat 6" | "Cat 5",
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
                  >
                    <option value="Fiber Optic">Fiber Optic (FTTH)</option>
                    <option value="Cat 6">Cat 6</option>
                    <option value="Cat 5">Cat 5</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t("Full Installation Address *", "সংযোগের পূর্ণ ঠিকানা *")}
                </label>
                <textarea
                  required
                  rows={2}
                  value={form.address}
                  onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                  placeholder={t("House, Floor/Flat, Road, Landmark", "বাড়ি, তলা/ফ্ল্যাট, রোড, ল্যান্ডমার্ক")}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  {t("Preferred Installation Slot", "সুবিধাজনক সময়")}
                </label>
                <select
                  value={form.preferredSlot}
                  onChange={(e) => setForm((f) => ({ ...f, preferredSlot: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
                >
                  <option>Morning (10 AM – 1 PM)</option>
                  <option>Afternoon (2 PM – 6 PM)</option>
                  <option>Evening (6 PM – 9 PM)</option>
                </select>
              </div>

              {error ? <p className="text-xs font-semibold text-rose-600">{error}</p> : null}

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#f5820d] py-3 text-sm font-bold text-white shadow-md shadow-orange-500/25 hover:bg-[#d96b00] disabled:opacity-60 transition cursor-pointer"
              >
                {submitting
                  ? t("Submitting Order...", "অর্ডার পাঠানো হচ্ছে...")
                  : t("Confirm Connection Request", "সংযোগের অর্ডার নিশ্চিত করুন")}
                <ArrowRight className="h-4 w-4" />
              </button>
              <p className="text-center text-[11px] text-slate-400">
                {t(
                  "No advance online payment required. Our team confirms feasibility first.",
                  "অগ্রিম পেমেন্টের প্রয়োজন নেই—আমাদের টিম আগে এলাকা যাচাই করে নিশ্চিত করবে।"
                )}
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
