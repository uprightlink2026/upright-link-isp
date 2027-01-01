"use client";

import React, { useEffect, useState } from "react";
import {
  Wallet,
  CreditCard,
  Plus,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { PaymentCardsGrid } from "@/components/PaymentCardsGrid";
import { ReceiptModal } from "@/components/ReceiptModal";
import type { Customer, DashboardKPIs, PaymentMethod, PaymentRecord } from "@/lib/types";
import { formatBdt } from "@/lib/constants";
import { authFetch } from "@/lib/auth";

type StatusTab = "Pending" | "All" | "Verified" | "Rejected";

export default function AdminBillingPage() {
  const [kpis, setKpis] = useState<DashboardKPIs>();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [dueCustomers, setDueCustomers] = useState<Customer[]>([]);
  const [statusTab, setStatusTab] = useState<StatusTab>("All");
  const [initializedTab, setInitializedTab] = useState(false);
  const [methodFilter, setMethodFilter] = useState("All");
  const [receipt, setReceipt] = useState<PaymentRecord | null>(null);
  const [toast, setToast] = useState("");

  const [collectOpen, setCollectOpen] = useState(false);
  const [collectCust, setCollectCust] = useState("");
  const [collectAmt, setCollectAmt] = useState(500);
  const [collectDiscount, setCollectDiscount] = useState(0);
  const [collectTrx, setCollectTrx] = useState("");
  const [collectMonth, setCollectMonth] = useState("January 2027");
  const [collectMethod, setCollectMethod] = useState<PaymentMethod>("Cash");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const load = async () => {
    const res = await fetch("/api/state");
    const data = await res.json();
    const list: PaymentRecord[] = data.payments || [];
    setKpis(data.kpis);
    setPayments(list);
    if (!initializedTab) {
      setInitializedTab(true);
      if (list.some((p) => p.status === "Pending")) {
        setStatusTab("Pending");
      }
    }
    const dues = (data.customers || []).filter((c: Customer) => c.dueAmount > 0);
    setDueCustomers(dues);
    if (dues[0] && !collectCust) {
      setCollectCust(dues[0].id);
      setCollectAmt(dues[0].dueAmount);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pendingCount = payments.filter((p) => p.status === "Pending").length;
  const verifiedCount = payments.filter((p) => (p.status || "Verified") === "Verified").length;
  const rejectedCount = payments.filter((p) => p.status === "Rejected").length;

  const filteredPayments = payments.filter((p) => {
    const st = p.status || "Verified";
    if (statusTab !== "All" && st !== statusTab) return false;
    if (methodFilter !== "All" && p.method !== methodFilter) return false;
    return true;
  });

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: collectCust,
        amount: collectAmt,
        discount: collectDiscount,
        trxId: collectTrx.trim() || undefined,
        billMonth: collectMonth,
        method: collectMethod,
        source: "Admin Desk",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCollectOpen(false);
      setCollectTrx("");
      setCollectDiscount(0);
      setReceipt(data.payment);
      notify(`Collected ${formatBdt(collectAmt)} (${data.payment.receiptNo})`);
      load();
    }
  };

  return (
    <AdminShell kpis={kpis}>
      <div className="space-y-5">
        {toast ? (
          <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#1e242b] text-white px-4 py-3 text-xs font-bold shadow-xl border border-orange-500/40">
            {toast}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">Billing &amp; Payments</h1>
            <p className="text-xs opacity-60">
              Tap any bill card to view full details, edit status (Received / Not Received), or print receipt.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCollectOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5820d] px-4 py-2.5 text-xs font-bold text-white cursor-pointer shadow-sm"
          >
            <Plus className="h-4 w-4" /> Collect Payment
          </button>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "Pending Verify", val: `${pendingCount} (${formatBdt(kpis?.pendingPaymentAmount ?? 0)})`, cls: "text-amber-600" },
            { label: "Monthly Collected", val: formatBdt(kpis?.monthlyCollected ?? 0), cls: "text-emerald-600" },
            { label: "Total Due Balance", val: formatBdt(kpis?.totalDue ?? 0), cls: "text-rose-500" },
            { label: "Collected Today", val: formatBdt(kpis?.todayCollected ?? 0), cls: "text-[#f5820d]" },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl border border-slate-200/80 bg-[var(--ul-surface)] p-4">
              <p className="text-[11px] opacity-60 font-semibold flex items-center gap-1.5">
                <Wallet className="h-3.5 w-3.5" /> {k.label}
              </p>
              <p className={`mt-1.5 text-lg sm:text-xl font-extrabold ${k.cls}`}>{k.val}</p>
            </div>
          ))}
        </div>

        {/* Status Verification Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "Pending" as StatusTab, label: `Pending Verification (${pendingCount})`, activeCls: "bg-amber-500 text-white" },
            { id: "All" as StatusTab, label: `All Payments (${payments.length})`, activeCls: "bg-[#f5820d] text-white" },
            { id: "Verified" as StatusTab, label: `Received (${verifiedCount})`, activeCls: "bg-emerald-600 text-white" },
            { id: "Rejected" as StatusTab, label: `Not Received (${rejectedCount})`, activeCls: "bg-rose-600 text-white" },
          ].map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setStatusTab(tb.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                statusTab === tb.id
                  ? `${tb.activeCls} shadow-sm`
                  : "bg-[var(--ul-surface)] border border-slate-200/80 hover:border-[#f5820d]"
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {/* Method Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {["All", "bKash Send Money", "Nagad Send Money", "Rocket", "Upay", "TallyPay QR", "SSLCommerz", "Cash"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethodFilter(m)}
              className={`rounded-full px-3 py-1 text-[11px] font-bold cursor-pointer ${
                methodFilter === m
                  ? "bg-[#1e242b] text-white"
                  : "bg-[var(--ul-surface)] border border-slate-200/70 opacity-80"
              }`}
            >
              {m === "bKash Send Money" ? "bKash" : m === "Nagad Send Money" ? "Nagad" : m}
            </button>
          ))}
        </div>

        {/* Payment Bill Cards Grid — NO side-scrolling on mobile or desktop! */}
        <PaymentCardsGrid
          payments={filteredPayments}
          onUpdated={load}
          onNotify={notify}
          emptyText="No payments in this tab right now."
        />

        {/* Due Customers Quick List */}
        <div className="rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] p-5 space-y-3">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-rose-500" /> Due Customers ({dueCustomers.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {dueCustomers.slice(0, 9).map((c) => (
              <div key={c.id} className="rounded-2xl border border-slate-200/60 p-3.5 flex items-center justify-between text-xs gap-2">
                <div className="min-w-0">
                  <p className="font-bold truncate">
                    {c.fullName} <span className="font-mono text-[#f5820d]">({c.code})</span>
                  </p>
                  <p className="opacity-60">{c.status} · {c.packageName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCollectCust(c.id);
                    setCollectAmt(c.dueAmount);
                    setCollectOpen(true);
                  }}
                  className="shrink-0 rounded-lg bg-rose-500/15 px-2.5 py-1.5 font-extrabold text-rose-600 cursor-pointer"
                >
                  {formatBdt(c.dueAmount)}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Direct Admin Collect Payment Modal */}
      {collectOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleCollect} className="w-full max-w-md rounded-3xl bg-[var(--ul-surface)] p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Record Bill Collection</h2>
              <button type="button" onClick={() => setCollectOpen(false)} className="cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <select
              value={collectCust}
              onChange={(e) => {
                const c = dueCustomers.find((x) => x.id === e.target.value);
                setCollectCust(e.target.value);
                if (c) setCollectAmt(c.dueAmount);
              }}
              className="w-full rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-3 py-2.5"
            >
              {dueCustomers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.fullName} (Due {formatBdt(c.dueAmount)})
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="opacity-65 font-bold block mb-1">Amount (৳)</label>
                <input
                  type="number"
                  min={50}
                  required
                  value={collectAmt}
                  onChange={(e) => setCollectAmt(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5 font-bold"
                />
              </div>
              <div>
                <label className="opacity-65 font-bold block mb-1">Discount (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={collectDiscount}
                  onChange={(e) => setCollectDiscount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="opacity-65 font-bold block mb-1">Bill Month</label>
                <input
                  type="text"
                  value={collectMonth}
                  onChange={(e) => setCollectMonth(e.target.value)}
                  className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5"
                />
              </div>
              <div>
                <label className="opacity-65 font-bold block mb-1">TrxID (optional)</label>
                <input
                  type="text"
                  value={collectTrx}
                  onChange={(e) => setCollectTrx(e.target.value)}
                  placeholder="Auto if blank"
                  className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5 font-mono"
                />
              </div>
            </div>
            <select
              value={collectMethod}
              onChange={(e) => setCollectMethod(e.target.value as PaymentMethod)}
              className="w-full rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-3 py-2.5"
            >
              <option value="Cash">Cash</option>
              <option value="bKash Send Money">bKash Send Money</option>
              <option value="Nagad Send Money">Nagad Send Money</option>
              <option value="Rocket">Rocket</option>
              <option value="TallyPay QR">TallyPay QR</option>
              <option value="SSLCommerz">SSLCommerz</option>
            </select>
            <button type="submit" className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white cursor-pointer">
              Confirm Received &amp; Print Receipt
            </button>
          </form>
        </div>
      ) : null}

      <ReceiptModal payment={receipt} onClose={() => setReceipt(null)} />
    </AdminShell>
  );
}
