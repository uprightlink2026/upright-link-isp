"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Phone,
  AlertCircle,
  Wifi,
  WifiOff,
  Receipt,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";
import { ReceiptModal } from "@/components/ReceiptModal";
import type { PaymentMethod, PaymentRecord } from "@/lib/types";
import { PAYMENT_METHOD_META, formatBdt, formatDateShort } from "@/lib/constants";
import { useLang } from "@/lib/i18n";

interface SafeCustomer {
  id: string;
  cid: number;
  code: string;
  username: string;
  fullName: string;
  phone: string;
  zone: string;
  packageName: string;
  monthlyFee: number;
  status: string;
  isOnline: boolean;
  expiryDate: string;
  dueAmount: number;
  advanceAmount: number;
}

const METHODS: PaymentMethod[] = [
  "bKash Send Money",
  "Nagad Send Money",
  "Rocket",
  "Upay",
  "TallyPay QR",
  "SSLCommerz",
];

function QuickPayInner() {
  const { t, lang } = useLang();
  const params = useSearchParams();
  const initialQuery = params.get("q") || "";

  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [customer, setCustomer] = useState<SafeCustomer | null>(null);
  const [recentPayments, setRecentPayments] = useState<PaymentRecord[]>([]);
  const [method, setMethod] = useState<PaymentMethod>("bKash Send Money");
  const [amount, setAmount] = useState<number>(0);
  const [senderPhone, setSenderPhone] = useState("");
  const [trxId, setTrxId] = useState("");
  const [paying, setPaying] = useState(false);
  const [submittedNote, setSubmittedNote] = useState("");
  const [receipt, setReceipt] = useState<PaymentRecord | null>(null);

  const performLookup = async (qStr: string) => {
    const clean = qStr.trim();
    if (!clean) return;
    setLoading(true);
    setError("");
    setSubmittedNote("");
    try {
      const res = await fetch(`/api/lookup?q=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setCustomer(null);
        setRecentPayments([]);
        setError(data.error || "Customer not found");
      } else {
        setCustomer(data.customer);
        setRecentPayments((data.payments || []).slice(0, 4));
        setAmount(data.customer.dueAmount > 0 ? data.customer.dueAmount : data.customer.monthlyFee || 500);
      }
    } catch {
      setError("Network error while looking up bill.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery) {
      performLookup(initialQuery);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer || amount <= 0) return;
    if (!trxId.trim()) {
      setError(
        t(
          "Please enter your bKash/Nagad/Rocket Transaction ID (TrxID) so admin can verify your payment.",
          "অ্যাডমিন যাচাইয়ের জন্য আপনার বিকাশ/নগদ/রকেট ট্রানজেকশন আইডি (TrxID) লিখুন।"
        )
      );
      return;
    }
    setPaying(true);
    setError("");
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: customer.id,
          amount,
          method,
          senderPhone: senderPhone.trim(),
          trxId: trxId.trim(),
          billMonth: "January 2027",
          source: "Quick Pay",
          collectedBy: "Upright Link Quick Pay",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Payment failed");
      } else {
        setReceipt(data.payment);
        setRecentPayments((prev) => [data.payment, ...prev].slice(0, 4));
        setSubmittedNote(
          t(
            `Submitted TrxID "${data.payment.trxId}" for admin verification. Your balance will update as soon as it is confirmed as received.`,
            `TrxID "${data.payment.trxId}" যাচাইয়ের জন্য অ্যাডমিন প্যানেলে পাঠানো হয়েছে। অ্যাডমিন কনফার্ম করলেই বিল আপডেট হবে।`
          )
        );
        setTrxId("");
        setSenderPhone("");
      }
    } catch {
      setError("Could not process payment.");
    } finally {
      setPaying(false);
    }
  };

  const methodMeta = PAYMENT_METHOD_META[method];

  return (
    <main className="flex-1 mx-auto max-w-5xl w-full px-4 py-12 sm:px-6 space-y-8">
      <div className="text-center max-w-2xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
          <CreditCard className="h-3.5 w-3.5" />
          {t("No Login Required · Instant Reconnect", "লগইন ছাড়াই দ্রুত বিল পরিশোধ")}
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-[#1e242b]">
          {t("Upright Link Quick Payment", "আপরাইট লিংক কুইক পেমেন্ট")}
        </h1>
        <p className="text-sm text-slate-600">
          {t(
            "Enter your UP Customer Code, CID, Username, or registered mobile number to check your bill and renew immediately.",
            "আপনার UP কাস্টমার কোড, CID, ইউজারনেম বা মোবাইল নম্বর লিখে বিল দেখুন এবং সাথে সাথে পরিশোধ করুন।"
          )}
        </p>
      </div>

      {/* Search card */}
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-slate-200 shadow-sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            performLookup(query);
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="h-5 w-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("e.g. UP105, 102, ariful101, or 01700-000105", "যেমন UP105, 102, ariful101, বা 01700-000105")}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-12 pr-4 py-3.5 text-sm font-medium outline-none focus:border-[#f5820d] focus:bg-white transition"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[#f5820d] px-7 py-3.5 text-sm font-bold text-white shadow-md shadow-orange-500/25 hover:bg-[#d96b00] disabled:opacity-60 transition cursor-pointer"
          >
            {loading ? t("Searching...", "খোঁজা হচ্ছে...") : t("Search Bill", "বিল দেখুন")}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-semibold">{t("Quick demo accounts:", "ডেমো অ্যাকাউন্ট:")}</span>
          {[
            { code: "UP105", label: "UP105 (Expired · ৳800 Due)" },
            { code: "UP102", label: "UP102 (Active · ৳500 Due)" },
            { code: "UP107", label: "UP107 (Expired · ৳1,000 Due)" },
            { code: "UP101", label: "UP101 (Active · Paid)" },
          ].map((d) => (
            <button
              key={d.code}
              type="button"
              onClick={() => {
                setQuery(d.code);
                performLookup(d.code);
              }}
              className="rounded-full bg-orange-50 border border-orange-200 px-3 py-1 font-bold text-[#d96b00] hover:bg-orange-100 transition cursor-pointer"
            >
              {d.label}
            </button>
          ))}
        </div>

        {error ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        ) : null}
      </div>

      {/* Bill & Payment Panel */}
      {customer ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in-up">
          {/* Account Summary (Light Mode default) */}
          <div className="lg:col-span-5 ul-card-accent rounded-3xl bg-gradient-to-br from-orange-50/80 via-white to-slate-50 border border-orange-200/80 p-6 sm:p-7 text-[#1e242b] space-y-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#d96b00]">
                {customer.code} · CID {customer.cid}
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                  customer.isOnline
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-rose-100 text-rose-700"
                }`}
              >
                {customer.isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
                {customer.isOnline ? "Online" : "Offline"}
              </span>
            </div>

            <div>
              <h2 className="text-2xl font-extrabold text-[#1e242b]">{customer.fullName}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {customer.zone} · {customer.phone}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-white p-3 border border-slate-200">
                <p className="text-slate-500">Package</p>
                <p className="mt-1 font-bold text-[#1e242b]">{customer.packageName}</p>
              </div>
              <div className="rounded-2xl bg-white p-3 border border-slate-200">
                <p className="text-slate-500">Status</p>
                <p className={`mt-1 font-bold ${customer.status === "Active" ? "text-emerald-600" : "text-[#d96b00]"}`}>
                  {customer.status}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-3 border border-slate-200">
                <p className="text-slate-500">Expiry Date</p>
                <p className="mt-1 font-bold text-[#1e242b]">{formatDateShort(customer.expiryDate)}</p>
              </div>
              <div className="rounded-2xl bg-white p-3 border border-slate-200">
                <p className="text-slate-500">Advance</p>
                <p className="mt-1 font-bold text-sky-600">{formatBdt(customer.advanceAmount)}</p>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-orange-200 p-4 flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">{t("Current Due Amount", "মোট বকেয়া বিল")}</span>
              <span className={`text-2xl font-extrabold ${customer.dueAmount > 0 ? "text-[#f5820d]" : "text-emerald-600"}`}>
                {formatBdt(customer.dueAmount)}
              </span>
            </div>

            {recentPayments.length > 0 ? (
              <div className="pt-2 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {t("Recent Submissions", "সাম্প্রতিক পেমেন্ট স্ট্যাটাস")}
                </p>
                {recentPayments.map((rp) => {
                  const st = rp.status || "Verified";
                  return (
                    <div
                      key={rp.id}
                      className="rounded-xl bg-white border border-slate-200 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-bold text-[#1e242b] truncate">
                          {rp.trxId} · {formatBdt(rp.amount)}
                        </p>
                        {st === "Rejected" && rp.rejectionReason ? (
                          <p className="text-[10px] text-rose-600 truncate">{rp.rejectionReason}</p>
                        ) : null}
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          st === "Pending"
                            ? "bg-amber-100 text-amber-800"
                            : st === "Rejected"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {st === "Pending" ? "Pending" : st === "Rejected" ? "Not Received" : "Verified"}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>

          {/* Checkout Form */}
          <form
            onSubmit={handlePay}
            className="lg:col-span-7 rounded-3xl bg-white p-6 sm:p-7 border border-slate-200 shadow-sm space-y-5"
          >
            <h3 className="text-lg font-extrabold text-[#1e242b]">
              {t("Select Payment Gateway", "পেমেন্ট মাধ্যম নির্বাচন করুন")}
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {METHODS.map((m) => {
                const meta = PAYMENT_METHOD_META[m];
                const active = method === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                      active
                        ? "border-[#f5820d] bg-orange-50/70 ring-2 ring-[#f5820d]/25"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className="inline-block rounded-md px-2 py-0.5 text-[10px] font-extrabold text-white"
                      style={{ backgroundColor: meta.color }}
                    >
                      {meta.short}
                    </span>
                    <p className="mt-1.5 text-xs font-bold text-slate-700 truncate">{m}</p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{lang === "bn" ? methodMeta.instructionBn : methodMeta.instruction}</span>
            </div>

            {submittedNote ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-semibold text-amber-900">
                {submittedNote}
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  {t("Amount (BDT)", "টাকার পরিমাণ (৳)")}
                </label>
                <input
                  type="number"
                  min={100}
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-extrabold outline-none focus:border-[#f5820d] focus:bg-white"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  {t("Sender Number", "যে নম্বর থেকে পাঠিয়েছেন")}
                </label>
                <input
                  type="tel"
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder="017XX-XXXXXX"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#f5820d] focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  {t("Transaction ID (TrxID) *", "ট্রানজেকশন আইডি (TrxID) *")}
                </label>
                <input
                  type="text"
                  required
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  placeholder="e.g. BK9X42Q1"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-mono outline-none focus:border-[#f5820d] focus:bg-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={paying}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#f5820d] py-3.5 text-sm font-bold text-white shadow-md shadow-orange-500/25 hover:bg-[#d96b00] disabled:opacity-60 transition cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {paying
                ? t("Submitting...", "পাঠানো হচ্ছে...")
                : `${t("Submit", "সাবমিট করুন")} ${formatBdt(amount)} via ${methodMeta.short}`}
            </button>

            <p className="text-center text-[11px] text-slate-500">
              {t(
                "Payments enter Pending Verification in Admin Billing until your TrxID is confirmed as received.",
                "আপনার TrxID অ্যাডমিন প্যানেলে পেন্ডিং অবস্থায় থাকবে—অ্যাডমিন চেক করে কনফার্ম করলেই বিল আপডেট হবে।"
              )}
            </p>
          </form>
        </div>
      ) : null}

      {/* Help Footer Strip */}
      <div className="rounded-2xl bg-orange-50 border border-orange-200 p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Phone className="h-5 w-5 text-[#f5820d]" />
          <div className="text-sm">
            <p className="font-extrabold text-[#1e242b]">{t("Need help paying your bill?", "বিল পরিশোধে সহায়তা প্রয়োজন?")}</p>
            <p className="text-xs text-slate-600">Call Upright Link Helpline: <strong>01353-046060</strong></p>
          </div>
        </div>
        {receipt ? (
          <button
            type="button"
            onClick={() => setReceipt(receipt)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e242b] px-4 py-2 text-xs font-bold text-white"
          >
            <Receipt className="h-4 w-4" /> View Last Receipt
          </button>
        ) : null}
      </div>

      <ReceiptModal payment={receipt} onClose={() => setReceipt(null)} />
    </main>
  );
}

export default function QuickPayPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fc]">
      <PublicNavbar />
      <Suspense fallback={<div className="flex-1 p-12 text-center text-sm text-slate-500">Loading Quick Pay...</div>}>
        <QuickPayInner />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
