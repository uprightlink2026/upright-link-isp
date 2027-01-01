"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  UserCircle2,
  Wifi,
  WifiOff,
  CreditCard,
  Download,
  Upload,
  LogOut,
  Receipt,
  Ticket,
  Gift,
  ArrowUpRight,
  Calendar,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";
import { ReceiptModal } from "@/components/ReceiptModal";
import { BrandLogo } from "@/components/BrandLogo";
import type { PaymentMethod, PaymentRecord, SupportTicket } from "@/lib/types";
import { formatBdt, formatDateShort, formatDateTime, getDaysRemaining } from "@/lib/constants";

interface PortalData {
  customer: {
    id: string;
    cid: number;
    code: string;
    username: string;
    fullName: string;
    phone: string;
    zone: string;
    address: string;
    packageId: string;
    packageName: string;
    monthlyFee: number;
    customerType: string;
    cableType: string;
    status: string;
    isOnline: boolean;
    billingCycle: number;
    expiryDate: string;
    dueAmount: number;
    advanceAmount: number;
    downloadGb: number;
    uploadGb: number;
    onlineFor: string;
  };
  payments: PaymentRecord[];
  tickets: SupportTicket[];
}

export default function PortalPage() {
  const [loginInput, setLoginInput] = useState("UP101");
  const [portal, setPortal] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"overview" | "payments" | "tickets" | "requests">("overview");
  const [receipt, setReceipt] = useState<PaymentRecord | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>("bKash Send Money");
  const [senderPhone, setSenderPhone] = useState("");
  const [trxId, setTrxId] = useState("");
  const [payError, setPayError] = useState("");
  const [payBusy, setPayBusy] = useState(false);
  const [reqSent, setReqSent] = useState("");

  const loadCustomer = async (code: string) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/lookup?q=${encodeURIComponent(code.trim())}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Customer not found");
        setPortal(null);
      } else {
        setPortal(data);
        try {
          window.localStorage.setItem("ul_portal_code", data.customer.code);
        } catch {
          // ignore
        }
      }
    } catch {
      setError("Unable to reach Upright Link server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("ul_portal_code");
      if (saved) loadCustomer(saved);
    } catch {
      // ignore
    }
  }, []);

  const handleLogout = () => {
    setPortal(null);
    try {
      window.localStorage.removeItem("ul_portal_code");
    } catch {
      // ignore
    }
  };

  const handlePortalPay = async () => {
    if (!portal) return;
    if (!trxId.trim()) {
      setPayError("Please enter your Transaction ID (TrxID) so admin can verify your payment.");
      return;
    }
    setPayError("");
    setPayBusy(true);
    try {
      const amount =
        portal.customer.dueAmount > 0 ? portal.customer.dueAmount : portal.customer.monthlyFee || 500;
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: portal.customer.id,
          amount,
          method: payMethod,
          senderPhone: senderPhone.trim(),
          trxId: trxId.trim(),
          source: "Customer Portal",
          collectedBy: "Customer Self-Care Portal",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setReceipt(data.payment);
        setTrxId("");
        setSenderPhone("");
        await loadCustomer(portal.customer.code);
      } else {
        setPayError(data.error || "Could not submit payment.");
      }
    } finally {
      setPayBusy(false);
    }
  };

  const handleServiceAction = async (issueCode: string, subject: string) => {
    if (!portal) return;
    const res = await fetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerCode: portal.customer.code,
        customerName: portal.customer.fullName,
        phone: portal.customer.phone,
        category: "Info",
        issueCode,
        subject,
        description: `Requested via Customer Self-Care Portal for ${portal.customer.code}`,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setReqSent(`Submitted token ${data.ticket.ticketCode} (${issueCode}).`);
      await loadCustomer(portal.customer.code);
    }
  };

  if (!portal) {
    return (
      <div className="min-h-screen flex flex-col bg-[#f6f8fc]">
        <PublicNavbar />
        <main className="flex-1 flex items-center justify-center p-4 py-12">
          <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 rounded-3xl overflow-hidden bg-white border border-slate-200 shadow-xl">
            <div className="ul-card-accent bg-gradient-to-br from-orange-50 via-white to-slate-50 border-b md:border-b-0 md:border-r border-slate-200 p-8 text-[#1e242b] flex flex-col justify-between relative overflow-hidden">
              <div className="pointer-events-none absolute -top-20 -right-20 h-64 w-64 rounded-full bg-[#f5820d]/15 blur-3xl" />
              <div className="relative">
                <BrandLogo variant="light" subtitle="Customer Self-Care" />
              </div>
              <div className="relative space-y-3 mt-10 md:mt-0">
                <h1 className="text-3xl font-extrabold leading-tight text-[#1e242b]">
                  Your Broadband.<br />In Your Hands.
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Check live online status, track monthly data usage, download receipts, pay bills, or request upgrades anytime.
                </p>
              </div>
              <div className="relative pt-6 text-xs text-slate-500">
                Helpline: <strong className="text-[#d96b00]">01353-046060</strong>
              </div>
            </div>

            <div className="p-8 sm:p-10 space-y-6">
              <div>
                <h2 className="text-2xl font-extrabold text-[#1e242b]">Customer Portal Login</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Enter your Upright Link UP Code, username, or registered phone.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  loadCustomer(loginInput);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">
                    UP Code / Username / Mobile
                  </label>
                  <input
                    type="text"
                    value={loginInput}
                    onChange={(e) => setLoginInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium outline-none focus:border-[#f5820d] focus:bg-white"
                    required
                  />
                </div>
                {error ? <p className="text-xs font-semibold text-rose-600">{error}</p> : null}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full rounded-xl bg-[#f5820d] py-3 text-sm font-bold text-white shadow-md shadow-orange-500/25 hover:bg-[#d96b00] transition cursor-pointer"
                >
                  {loading ? "Signing in..." : "Login to Self-Care Portal"}
                </button>
              </form>

              <div className="pt-4 border-t border-slate-100 space-y-2">
                <p className="text-xs font-bold text-slate-500">1-Click Demo Customer Accounts:</p>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { code: "UP101", desc: "Ariful Islam · Active · 25 Mbps" },
                    { code: "UP105", desc: "Rashedul Karim · Expired · ৳800 Due" },
                    { code: "UP112", desc: "Apex Studio BD · Corporate · 80 Mbps" },
                  ].map((d) => (
                    <button
                      key={d.code}
                      type="button"
                      onClick={() => {
                        setLoginInput(d.code);
                        loadCustomer(d.code);
                      }}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs hover:border-[#f5820d] hover:bg-orange-50/50 transition cursor-pointer"
                    >
                      <span>
                        <strong className="text-[#d96b00]">{d.code}</strong> — {d.desc}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
        <PublicFooter />
      </div>
    );
  }

  const c = portal.customer;
  const daysLeft = getDaysRemaining(c.expiryDate);

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fc]">
      <PublicNavbar />

      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-8 sm:px-6 space-y-6">
        {/* Header Card (Light Mode default) */}
        <div className="ul-card-accent rounded-3xl bg-gradient-to-r from-orange-50/90 via-white to-slate-50 border border-orange-200/80 p-6 sm:p-8 text-[#1e242b] flex flex-wrap items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f5820d] text-white shadow-sm">
              <UserCircle2 className="h-8 w-8" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-extrabold text-[#1e242b]">{c.fullName}</h1>
                <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-[#d96b00]">
                  {c.code}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    c.isOnline ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {c.isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                  {c.isOnline ? `Online (${c.onlineFor})` : "Offline"}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {c.packageName} · {c.zone} · {c.cableType}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#1e242b] hover:border-rose-300 hover:text-rose-600 transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </div>

        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#f5820d]" /> Expiry Date
            </p>
            <p className="mt-2 text-lg font-extrabold text-[#1e242b]">{formatDateShort(c.expiryDate)}</p>
            <p className={`text-xs font-bold mt-0.5 ${daysLeft < 0 ? "text-rose-600" : "text-emerald-600"}`}>
              {daysLeft < 0 ? `Expired ${Math.abs(daysLeft)}d ago` : `${daysLeft} days left`}
            </p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <CreditCard className="h-3.5 w-3.5 text-rose-500" /> Due Balance
            </p>
            <p className={`mt-2 text-2xl font-extrabold ${c.dueAmount > 0 ? "text-rose-600" : "text-emerald-600"}`}>
              {formatBdt(c.dueAmount)}
            </p>
            <p className="text-xs text-slate-400">Advance: {formatBdt(c.advanceAmount)}</p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Download className="h-3.5 w-3.5 text-sky-500" /> Monthly Download
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#1e242b]">{c.downloadGb.toFixed(1)} <span className="text-xs font-bold text-slate-400">GB</span></p>
          </div>
          <div className="rounded-2xl bg-white border border-slate-200 p-5">
            <p className="text-xs text-slate-500 flex items-center gap-1.5">
              <Upload className="h-3.5 w-3.5 text-indigo-500" /> Monthly Upload
            </p>
            <p className="mt-2 text-2xl font-extrabold text-[#1e242b]">{c.uploadGb.toFixed(1)} <span className="text-xs font-bold text-slate-400">GB</span></p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { id: "overview" as const, label: "Overview & Quick Pay" },
            { id: "payments" as const, label: `Payment History (${portal.payments.length})` },
            { id: "tickets" as const, label: `My Tickets (${portal.tickets.length})` },
            { id: "requests" as const, label: "Upgrade / Shift / Refer" },
          ].map((tb) => (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTab(tb.id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                tab === tb.id
                  ? "bg-[#f5820d] text-white shadow-sm"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tb.label}
            </button>
          ))}
        </div>

        {tab === "overview" ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-[#1e242b]">Quick Renew Bill</h2>
              <p className="text-xs text-slate-500">
                Renew your {c.packageName} ({formatBdt(c.monthlyFee)}/mo) instantly.
              </p>
              <select
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold outline-none"
              >
                <option value="bKash Send Money">bKash Send Money</option>
                <option value="Nagad Send Money">Nagad Send Money</option>
                <option value="Rocket">Rocket</option>
                <option value="TallyPay QR">TallyPay QR</option>
                <option value="SSLCommerz">SSLCommerz (Card)</option>
              </select>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="tel"
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder="Sender Phone (optional)"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs outline-none focus:border-[#f5820d]"
                />
                <input
                  type="text"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  placeholder="Transaction ID (TrxID) *"
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-mono outline-none focus:border-[#f5820d]"
                />
              </div>
              {payError ? <p className="text-xs font-semibold text-rose-600">{payError}</p> : null}
              <button
                type="button"
                disabled={payBusy}
                onClick={handlePortalPay}
                className="w-full rounded-xl bg-[#f5820d] py-3 text-sm font-bold text-white hover:bg-[#d96b00] transition cursor-pointer"
              >
                {payBusy
                  ? "Submitting..."
                  : `Submit ${formatBdt(c.dueAmount > 0 ? c.dueAmount : c.monthlyFee || 500)} for Verification`}
              </button>
            </div>

            <div className="rounded-3xl bg-gradient-to-br from-orange-50 to-amber-50 border border-orange-200 p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#d96b00]">
                <Gift className="h-5 w-5" />
                <h2 className="text-lg font-extrabold">Refer a Neighbor &amp; Save</h2>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                Share your referral code <strong className="font-mono text-[#d96b00]">{c.code}-REF</strong> with friends in your building. Both of you receive ৳200 bill discount when they activate!
              </p>
              <Link
                href="/new-connection"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1e242b] px-4 py-2.5 text-xs font-bold text-white"
              >
                Refer Now <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ) : null}

        {tab === "payments" ? (
          <div className="rounded-3xl bg-white border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Receipt</th>
                    <th className="px-5 py-3">Bill Month</th>
                    <th className="px-5 py-3">Method &amp; TrxID</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3 text-right">PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {portal.payments.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-5 py-8 text-center text-slate-500 text-xs">
                        No payment records yet.
                      </td>
                    </tr>
                  ) : (
                    portal.payments.map((p) => {
                      const st = p.status || "Verified";
                      return (
                        <tr key={p.id}>
                          <td className="px-5 py-3.5 font-mono font-bold text-[#d96b00]">{p.receiptNo}</td>
                          <td className="px-5 py-3.5">{p.billMonth}</td>
                          <td className="px-5 py-3.5">
                            <div>{p.method}</div>
                            <div className="font-mono text-[10px] text-slate-500">{p.trxId}</div>
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                st === "Pending"
                                  ? "bg-amber-100 text-amber-800"
                                  : st === "Rejected"
                                  ? "bg-rose-100 text-rose-700"
                                  : "bg-emerald-100 text-emerald-700"
                              }`}
                            >
                              {st === "Pending" ? "Pending" : st === "Rejected" ? "Not Received" : "Verified"}
                            </span>
                            {st === "Rejected" && p.rejectionReason ? (
                              <div className="text-[10px] text-rose-600 mt-0.5">{p.rejectionReason}</div>
                            ) : null}
                          </td>
                          <td className="px-5 py-3.5 font-extrabold">{formatBdt(p.amount)}</td>
                          <td className="px-5 py-3.5 text-xs text-slate-500">{formatDateTime(p.createdAt)}</td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => setReceipt(p)}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-orange-100 hover:text-[#d96b00] cursor-pointer"
                            >
                              <Receipt className="h-3.5 w-3.5" /> Receipt
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {tab === "tickets" ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#1e242b] flex items-center gap-2">
                <Ticket className="h-5 w-5 text-[#f5820d]" /> My Support Tokens
              </h2>
              <Link href="/support" className="text-xs font-bold text-[#d96b00] hover:underline">
                + Open New Ticket
              </Link>
            </div>
            {portal.tickets.length === 0 ? (
              <p className="text-sm text-slate-500">No open or past support tokens for {c.code}.</p>
            ) : (
              <div className="space-y-3">
                {portal.tickets.map((tk) => (
                  <div key={tk.id} className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono font-bold text-[#d96b00]">{tk.ticketCode} · {tk.issueCode}</p>
                      <p className="font-bold text-slate-900 mt-0.5">{tk.subject}</p>
                      <p className="text-xs text-slate-500 mt-1">Assigned: {tk.assignedTo}</p>
                    </div>
                    <span className="rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#d96b00]">
                      {tk.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : null}

        {tab === "requests" ? (
          <div className="rounded-3xl bg-white border border-slate-200 p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[#1e242b]">1-Click Self-Service Requests</h2>
            {reqSent ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-bold text-emerald-700">
                {reqSent}
              </div>
            ) : null}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { code: "Package Upgrade", desc: "Request a higher Mbps speed tier with zero downtime." },
                { code: "House Shift", desc: "Relocating inside Upright Link coverage? Book fiber shift." },
                { code: "Request For MAC Change", desc: "Upgraded your Wi-Fi router? Reset bound MAC address." },
              ].map((item) => (
                <div key={item.code} className="rounded-2xl border border-slate-200 p-5 flex flex-col justify-between gap-4">
                  <div>
                    <h3 className="font-extrabold text-[#1e242b]">{item.code}</h3>
                    <p className="text-xs text-slate-600 mt-1">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleServiceAction(item.code, `${item.code} request by ${c.code}`)}
                    className="rounded-xl bg-[#1e242b] py-2 text-xs font-bold text-white hover:bg-[#f5820d] transition cursor-pointer"
                  >
                    Submit Request
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </main>

      <ReceiptModal payment={receipt} onClose={() => setReceipt(null)} />
      <PublicFooter />
    </div>
  );
}
