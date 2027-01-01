"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Zap, ArrowRight, Home, Building2 } from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";
import type { ConnectionRequest, CoverageZone, PackagePlan } from "@/lib/types";
import { formatBdt } from "@/lib/constants";
import { useLang } from "@/lib/i18n";

function NewConnectionInner() {
  const { t } = useLang();
  const params = useSearchParams();
  const prePkg = params.get("pkg") || "";
  const preZone = params.get("zone") || "";

  const [packages, setPackages] = useState<PackagePlan[]>([]);
  const [zones, setZones] = useState<CoverageZone[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState<ConnectionRequest | null>(null);

  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    customerType: "Home" as "Home" | "Corporate",
    packageId: prePkg || "pkg-25",
    cableType: "Fiber Optic" as "Fiber Optic" | "Cat 6" | "Cat 5",
    zone: preZone || "",
    buildingName: "",
    address: "",
    preferredSlot: "Morning (10 AM – 1 PM)",
    note: "",
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/packages").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
    ])
      .then(([pData, sData]) => {
        setPackages(pData.packages || []);
        const zs: CoverageZone[] = sData.zones || [];
        setZones(zs);
        setForm((prev) => ({
          ...prev,
          packageId: prePkg || prev.packageId || pData.packages?.[1]?.id || "pkg-25",
          zone: preZone || prev.zone || zs[0]?.name || "Sector 7 Main Road",
        }));
      })
      .catch(() => {});
  }, [prePkg, preZone]);

  const selectedPkg = packages.find((p) => p.id === form.packageId) ?? packages[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit request");
      } else {
        setSubmitted(data.request);
      }
    } catch {
      setError("Network error while submitting request.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <main className="flex-1 mx-auto max-w-2xl w-full px-4 py-16 sm:px-6">
        <div className="rounded-3xl bg-white p-8 sm:p-10 border border-emerald-200 shadow-lg text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h1 className="text-3xl font-extrabold text-[#1e242b]">
            {t("Request Received!", "আপনার আবেদন গৃহীত হয়েছে!")}
          </h1>
          <p className="text-sm text-slate-600">
            {t(
              "Our Upright Link installation team will call you shortly to confirm fiber setup.",
              "আমাদের আপরাইট লিংক টেকনিশিয়ান টিম খুব শীঘ্রই কল করে সেটআপ সময় নিশ্চিত করবে।"
            )}
          </p>
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-left space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Tracking Code</span>
              <span className="font-mono font-extrabold text-[#f5820d]">{submitted.trackingCode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Customer Name</span>
              <span className="font-bold">{submitted.fullName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Selected Package</span>
              <span className="font-bold">{submitted.packageName} ({formatBdt(submitted.monthlyFee)}/mo)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Zone &amp; Slot</span>
              <span className="font-semibold">{submitted.zone} · {submitted.preferredSlot}</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/admin/customers?tab=requests"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1e242b] px-5 py-3 text-sm font-bold text-white hover:bg-[#373e47]"
            >
              View in Admin Leads <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-12 sm:px-6">
      <div className="mb-8 text-center max-w-2xl mx-auto">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#d96b00] mb-2">
          <Zap className="h-3.5 w-3.5" />
          {t("Same-Day / 24h Fiber Installation", "একই দিনে / ২৪ ঘণ্টায় ফাইবার সেটআপ")}
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#1e242b]">
          {t("Request New Connection", "নতুন সংযোগের আবেদন করুন")}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 rounded-3xl bg-white p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6"
        >
          {/* Connection type */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              {t("Connectivity Type", "সংযোগের ধরন")}
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(["Home", "Corporate"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, customerType: type }))}
                  className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold transition cursor-pointer ${
                    form.customerType === type
                      ? "border-[#f5820d] bg-orange-50 text-[#d96b00]"
                      : "border-slate-200 bg-white text-slate-600"
                  }`}
                >
                  {type === "Home" ? <Home className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
                  {type === "Home" ? t("Home Broadband", "হোম ব্রডব্যান্ড") : t("Corporate / Office", "কর্পোরেট / অফিস")}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                {t("Full Name / Organization *", "পূর্ণ নাম / প্রতিষ্ঠানের নাম *")}
              </label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
                placeholder="e.g. Tariqul Islam"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                {t("Mobile Number *", "মোবাইল নম্বর *")}
              </label>
              <input
                type="tel"
                required
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="017XX-XXXXXX"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                {t("Email (optional)", "ইমেইল (ঐচ্ছিক)")}
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                {t("Select Package *", "প্যাকেজ নির্বাচন করুন *")}
              </label>
              <select
                value={form.packageId}
                onChange={(e) => setForm((f) => ({ ...f, packageId: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold outline-none focus:border-[#f5820d] focus:bg-white"
              >
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatBdt(p.monthlyPrice)}/mo
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                {t("Coverage Zone / Area *", "কাভারেজ এলাকা *")}
              </label>
              <select
                value={form.zone}
                onChange={(e) => setForm((f) => ({ ...f, zone: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
              >
                {zones.map((z) => (
                  <option key={z.id} value={z.name}>
                    {z.name} ({z.availability})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                {t("Preferred Cable Type", "কেবলের ধরন")}
              </label>
              <select
                value={form.cableType}
                onChange={(e) =>
                  setForm((f) => ({ ...f, cableType: e.target.value as "Fiber Optic" | "Cat 6" | "Cat 5" }))
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
              >
                <option value="Fiber Optic">Fiber Optic (FTTH Recommended)</option>
                <option value="Cat 6">Cat 6</option>
                <option value="Cat 5">Cat 5</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                {t("Building / House Name", "ভবন / বাড়ির নাম")}
              </label>
              <input
                type="text"
                value={form.buildingName}
                onChange={(e) => setForm((f) => ({ ...f, buildingName: e.target.value }))}
                placeholder="e.g. Green Villa"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1.5">
                {t("Preferred Install Slot", "ইনস্টলেশনের সুবিধাজনক সময়")}
              </label>
              <select
                value={form.preferredSlot}
                onChange={(e) => setForm((f) => ({ ...f, preferredSlot: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
              >
                <option>Morning (10 AM – 1 PM)</option>
                <option>Afternoon (2 PM – 6 PM)</option>
                <option>Evening (6 PM – 9 PM)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              {t("Full Installation Address *", "পূর্ণ ঠিকানা *")}
            </label>
            <textarea
              required
              rows={2}
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              placeholder="House, Flat/Floor, Road, Landmark"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1.5">
              {t("Additional Note (optional)", "অতিরিক্ত তথ্য (ঐচ্ছিক)")}
            </label>
            <input
              type="text"
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="Router needed? Static IP query?"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
            />
          </div>

          {error ? <p className="text-sm font-semibold text-rose-600">{error}</p> : null}

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#f5820d] py-3.5 text-sm font-bold text-white shadow-md shadow-orange-500/25 hover:bg-[#d96b00] disabled:opacity-60 transition cursor-pointer"
          >
            {submitting ? t("Submitting...", "পাঠানো হচ্ছে...") : t("Submit Connection Request", "আবেদন জমা দিন")}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {/* Summary panel */}
        <div className="lg:col-span-4 space-y-5">
          {selectedPkg ? (
            <div className="ul-card-accent rounded-3xl bg-gradient-to-br from-orange-50/90 via-white to-slate-50 border border-orange-200/80 p-6 text-[#1e242b] space-y-4 sticky top-24 shadow-sm">
              <span className="inline-flex rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#d96b00]">
                Selected Plan Summary
              </span>
              <div>
                <h2 className="text-2xl font-extrabold">{selectedPkg.displayName}</h2>
                <p className="text-xs text-slate-500">{selectedPkg.name}</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-4xl font-extrabold text-[#f5820d]">{selectedPkg.speedMbps}</span>
                <span className="text-sm font-bold text-slate-500">Mbps</span>
              </div>
              <div className="space-y-2 pt-4 border-t border-slate-200 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Monthly Bill</span>
                  <span className="font-bold">{formatBdt(selectedPkg.monthlyPrice)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Standard Setup (OTC)</span>
                  <span className={`font-bold ${selectedPkg.otcFee === 0 ? "text-emerald-600" : ""}`}>
                    {selectedPkg.otcFee === 0 ? "FREE" : formatBdt(selectedPkg.otcFee)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">BDIX / Cache</span>
                  <span className="font-bold text-emerald-600">{selectedPkg.bdixSpeedMbps} Mbps</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 pt-2">
                No advance online payment required to submit a request. Our field engineer confirms feasibility first.
              </p>
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}

export default function NewConnectionPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fc]">
      <PublicNavbar />
      <Suspense fallback={<div className="flex-1 p-12 text-center text-sm text-slate-500">Loading form...</div>}>
        <NewConnectionInner />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
