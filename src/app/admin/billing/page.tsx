"use client";

import React, { useEffect, useState } from "react";
import {
  Wallet,
  Receipt,
  CreditCard,
  Plus,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  Edit3,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { ReceiptModal } from "@/components/ReceiptModal";
import type { Customer, DashboardKPIs, PaymentMethod, PaymentRecord } from "@/lib/types";
import { formatBdt, formatDateTime } from "@/lib/constants";

type StatusTab = "Pending" | "All" | "Verified" | "Rejected";

const REJECT_PRESETS = ["Wrong TrxID", "Amount Mismatch", "Payment Not Received"];

function statusBadge(status?: string) {
  const st = status || "Verified";
  if (st === "Pending") {
    return { label: "Pending", cls: "bg-amber-100 text-amber-800 border-amber-200", icon: Clock };
  }
  if (st === "Rejected") {
    return { label: "Not Received", cls: "bg-rose-100 text-rose-700 border-rose-200", icon: XCircle };
  }
  return { label: "Received", cls: "bg-emerald-100 text-emerald-700 border-emerald-200", icon: CheckCircle2 };
}

export default function AdminBillingPage() {
  const [kpis, setKpis] = useState<DashboardKPIs>();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [dueCustomers, setDueCustomers] = useState<Customer[]>([]);
  const [statusTab, setStatusTab] = useState<StatusTab>("All");
  const [initializedTab, setInitializedTab] = useState(false);
  const [methodFilter, setMethodFilter] = useState("All");
  const [receipt, setReceipt] = useState<PaymentRecord | null>(null);
  const [detailPayment, setDetailPayment] = useState<PaymentRecord | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PaymentRecord | null>(null);
  const [rejectReason, setRejectReason] = useState("Payment Not Received");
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

  const handleStatusChange = async (
    payment: PaymentRecord,
    action: "confirm" | "reject" | "pending",
    reason?: string
  ) => {
    const res = await fetch(`/api/payments/${payment.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        reason: reason || rejectReason,
        verifiedBy: "Admin Panel",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      if (action === "confirm") {
        notify(`Bill marked Received for ${payment.customerCode} (${formatBdt(payment.amount)})`);
      } else if (action === "reject") {
        notify(`Bill marked Not Received for ${payment.customerCode}`);
      } else {
        notify(`Payment ${payment.receiptNo} moved back to Pending`);
      }
      setDetailPayment(data.payment);
      setRejectTarget(null);
      await load();
    } else {
      notify(data.error || "Update failed");
    }
  };

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/payments", {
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
        collectedBy: "Admin Billing Desk",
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
        {filteredPayments.length === 0 ? (
          <div className="rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] p-10 text-center text-sm opacity-65">
            No payments in this tab right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredPayments.map((p) => {
              const badge = statusBadge(p.status);
              const BadgeIcon = badge.icon;
              const isPending = p.status === "Pending";
              return (
                <div
                  key={p.id}
                  onClick={() => setDetailPayment(p)}
                  className={`card-elevated rounded-2xl border p-4 bg-[var(--ul-surface)] shadow-sm space-y-3 cursor-pointer ${
                    isPending ? "border-amber-300 ring-1 ring-amber-200/70" : "border-slate-200/80"
                  }`}
                >
                  {/* Top row: Customer & Status */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] font-extrabold text-[#f5820d]">
                        {p.customerCode} · {p.receiptNo}
                      </span>
                      <h3 className="text-base font-extrabold truncate">{p.customerName}</h3>
                      <p className="text-[11px] opacity-60 truncate">
                        {p.packageName} · {p.billMonth}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${badge.cls}`}
                    >
                      <BadgeIcon className="h-3 w-3" />
                      {badge.label}
                    </span>
                  </div>

                  {/* Amount & TrxID Box */}
                  <div className="rounded-xl bg-slate-500/5 border border-slate-200/60 p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[10px] uppercase font-bold opacity-55">{p.method}</p>
                      <p className="font-mono text-xs font-extrabold truncate mt-0.5">
                        TrxID: {p.trxId}
                      </p>
                      {p.senderPhone ? (
                        <p className="text-[10px] opacity-65 mt-0.5">From: {p.senderPhone}</p>
                      ) : null}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-extrabold text-[#f5820d]">{formatBdt(p.amount)}</p>
                      <p className="text-[10px] opacity-55">{formatDateTime(p.createdAt)}</p>
                    </div>
                  </div>

                  {p.status === "Rejected" && p.rejectionReason ? (
                    <p className="text-[11px] font-semibold text-rose-600 bg-rose-500/10 rounded-lg px-2.5 py-1.5">
                      Reason: {p.rejectionReason}
                    </p>
                  ) : null}

                  {/* Direct Action Buttons */}
                  <div
                    className="flex flex-wrap gap-2 pt-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {isPending ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(p, "confirm")}
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Received
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectTarget(p);
                            setRejectReason("Payment Not Received");
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-rose-600 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Not Received
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setDetailPayment(p)}
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200/80 py-2 text-xs font-bold hover:border-[#f5820d] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5 text-[#f5820d]" /> Edit Status
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceipt(p)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl bg-slate-500/10 px-3 py-2 text-xs font-bold hover:bg-orange-500/20 hover:text-[#f5820d] cursor-pointer"
                        >
                          <Receipt className="h-3.5 w-3.5" /> Receipt
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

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

      {/* Full Bill Details & Edit Status Modal (no horizontal scroll!) */}
      {detailPayment ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-[var(--ul-surface)] text-[var(--ul-text)] p-6 shadow-2xl border border-slate-200/60 space-y-5 animate-fade-in-up">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200/60 pb-4">
              <div>
                <span className="font-mono text-xs font-extrabold text-[#f5820d]">
                  {detailPayment.receiptNo} · {detailPayment.customerCode}
                </span>
                <h2 className="text-xl font-extrabold">{detailPayment.customerName}</h2>
                <p className="text-xs opacity-60">CID {detailPayment.cid} · {detailPayment.packageName}</p>
              </div>
              <button
                type="button"
                onClick={() => setDetailPayment(null)}
                className="rounded-lg p-1.5 hover:bg-slate-500/10 cursor-pointer"
                aria-label="Close payment details"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-slate-500/5 p-3">
                <span className="opacity-55 block">Amount</span>
                <strong className="text-lg text-[#f5820d]">{formatBdt(detailPayment.amount)}</strong>
              </div>
              <div className="rounded-xl bg-slate-500/5 p-3">
                <span className="opacity-55 block">Current Status</span>
                <strong className="text-sm">{statusBadge(detailPayment.status).label}</strong>
              </div>
              <div className="rounded-xl bg-slate-500/5 p-3">
                <span className="opacity-55 block">Method</span>
                <strong>{detailPayment.method}</strong>
              </div>
              <div className="rounded-xl bg-slate-500/5 p-3">
                <span className="opacity-55 block">Transaction ID</span>
                <strong className="font-mono">{detailPayment.trxId}</strong>
              </div>
              <div className="rounded-xl bg-slate-500/5 p-3">
                <span className="opacity-55 block">Sender Number</span>
                <strong className="font-mono">{detailPayment.senderPhone || "Not provided"}</strong>
              </div>
              <div className="rounded-xl bg-slate-500/5 p-3">
                <span className="opacity-55 block">Source</span>
                <strong>{detailPayment.source}</strong>
              </div>
              <div className="col-span-2 rounded-xl bg-slate-500/5 p-3">
                <span className="opacity-55 block">Submitted / Date</span>
                <strong>{formatDateTime(detailPayment.createdAt)} · {detailPayment.billMonth}</strong>
              </div>
              {detailPayment.rejectionReason ? (
                <div className="col-span-2 rounded-xl bg-rose-500/10 text-rose-600 p-3 font-semibold">
                  Note: {detailPayment.rejectionReason}
                </div>
              ) : null}
            </div>

            {/* Edit Payment Verification Status */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200/60">
              <p className="text-xs font-extrabold uppercase tracking-wider opacity-65">
                Update Bill Status (পেয়েছি / পাই নাই)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleStatusChange(detailPayment, "confirm")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" /> Received
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange(detailPayment, "pending")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-white hover:bg-amber-600 cursor-pointer"
                >
                  <Clock className="h-4 w-4" /> Pending
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRejectTarget(detailPayment);
                    setRejectReason("Payment Not Received");
                  }}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                >
                  <XCircle className="h-4 w-4" /> Not Received
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setReceipt(detailPayment);
                setDetailPayment(null);
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200/80 py-2.5 text-xs font-bold hover:border-[#f5820d] cursor-pointer"
            >
              <Receipt className="h-4 w-4 text-[#f5820d]" /> View / Print Money Receipt
            </button>
          </div>
        </div>
      ) : null}

      {/* Reject Reason Modal */}
      {rejectTarget ? (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--ul-surface)] p-6 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-rose-600">Mark Not Received</h2>
              <button type="button" onClick={() => setRejectTarget(null)} className="cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="opacity-70">
              {rejectTarget.customerCode} · {rejectTarget.customerName} · TrxID{" "}
              <strong className="font-mono">{rejectTarget.trxId}</strong>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {REJECT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRejectReason(preset)}
                  className={`rounded-full px-3 py-1 font-bold border cursor-pointer ${
                    rejectReason === preset
                      ? "bg-rose-600 text-white border-rose-600"
                      : "border-slate-200/80"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Custom reason..."
              className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5 outline-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleStatusChange(rejectTarget, "reject", rejectReason)}
                className="flex-1 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white cursor-pointer"
              >
                Confirm Not Received
              </button>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-xl border border-slate-200/80 px-4 py-2.5 font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}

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
