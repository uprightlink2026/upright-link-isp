"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Wallet,
  TrendingUp,
  Wifi,
  Clock,
  Calendar,
  ArrowRight,
  UserCheck,
  UserX,
  AlertTriangle,
  Gift,
  UserMinus,
  UserPlus,
  Headphones,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import {
  BillingProgressRing,
  ClientGrowthBarChart,
  CustomerStatusDonut,
} from "@/components/AdminCharts";
import type { DashboardKPIs, DatabaseState } from "@/lib/types";
import { formatBdt, formatDateTime } from "@/lib/constants";

interface StateResponse extends DatabaseState {
  kpis: DashboardKPIs;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<StateResponse | null>(null);
  const [clockText, setClockText] = useState("");
  const [dateText, setDateText] = useState("");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setDateText(
        now.toLocaleDateString("en-US", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })
      );
      setClockText(
        now.toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateClock();
    const timer = window.setInterval(updateClock, 1000);
    fetch("/api/state")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {});
    return () => window.clearInterval(timer);
  }, []);

  const kpis = data?.kpis;

  const customerCards = [
    { label: "Total Clients", val: kpis?.totalClients ?? 0, href: "/admin/customers", icon: Users, color: "text-indigo-500 bg-indigo-500/10" },
    { label: "Active Clients", val: kpis?.activeClients ?? 0, href: "/admin/customers?status=Active", icon: UserCheck, color: "text-emerald-500 bg-emerald-500/10" },
    { label: "Expired Clients", val: kpis?.expiredClients ?? 0, href: "/admin/customers?status=Expired", icon: AlertTriangle, color: "text-purple-500 bg-purple-500/10" },
    { label: "Deactive Clients", val: kpis?.deactiveClients ?? 0, href: "/admin/customers?status=Deactive", icon: UserX, color: "text-rose-500 bg-rose-500/10" },
    { label: "Disabled Clients", val: kpis?.disabledClients ?? 0, href: "/admin/customers?status=Disabled", icon: UserMinus, color: "text-amber-500 bg-amber-500/10" },
    { label: "Free Clients", val: kpis?.freeClients ?? 0, href: "/admin/customers?status=Free", icon: Gift, color: "text-sky-500 bg-sky-500/10" },
    { label: "Left Clients", val: kpis?.leftClients ?? 0, href: "/admin/customers?status=Left", icon: UserMinus, color: "text-slate-500 bg-slate-500/10" },
    { label: "New This Month", val: kpis?.newThisMonth ?? 0, href: "/admin/customers?tab=requests", icon: UserPlus, color: "text-[#f5820d] bg-orange-500/10" },
  ];

  const recentPayments = data?.payments.slice(0, 10) ?? [];
  const openTickets = data?.tickets.filter((t) => t.status !== "Closed").length ?? 0;
  const closedTickets = data?.tickets.filter((t) => t.status === "Closed").length ?? 0;
  const pendingLeads = data?.requests.filter((r) => r.status === "Pending" || r.status === "Scheduled").length ?? 0;

  return (
    <AdminShell kpis={kpis}>
      <div className="space-y-6">
        {/* Greeting Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Upright Link Overview
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 font-semibold text-slate-600">
                <Calendar className="h-3.5 w-3.5 text-[#f5820d]" />
                {dateText || "Loading..."}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/70 bg-white/70 px-3 py-1 font-semibold text-slate-600 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-emerald-500" />
                {clockText || "--:--:--"}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(kpis?.pendingPayments ?? 0) > 0 ? (
              <Link
                href="/admin/billing"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-amber-600 transition"
              >
                Verify Payments ({kpis?.pendingPayments})
              </Link>
            ) : null}
            <Link
              href="/admin/customers?tab=requests"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-50 border border-orange-200 px-4 py-2 text-xs font-bold text-[#d96b00] hover:bg-orange-100 transition"
            >
              Pending Leads ({pendingLeads})
            </Link>
            <Link
              href="/admin/billing"
              className="inline-flex items-center gap-2 rounded-xl bg-[#f5820d] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#d96b00] transition"
            >
              Collect Payment <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Top 3 Visualization Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Customer Status Donut */}
          <div className="lg:col-span-4 rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold">Customer Status</h2>
                <p className="text-xs opacity-60">All customers by status</p>
              </div>
            </div>
            <CustomerStatusDonut
              total={kpis?.totalClients ?? 0}
              segments={[
                { label: "Active", count: kpis?.activeClients ?? 0, color: "#6366F1" },
                { label: "Deactive", count: kpis?.deactiveClients ?? 0, color: "#F43F5E" },
                { label: "Expired", count: kpis?.expiredClients ?? 0, color: "#A855F7" },
                { label: "Free", count: kpis?.freeClients ?? 0, color: "#0EA5E9" },
                { label: "Disabled / Left", count: (kpis?.disabledClients ?? 0) + (kpis?.leftClients ?? 0), color: "#F59E0B" },
              ]}
            />
          </div>

          {/* Billing Snapshot */}
          <div className="lg:col-span-4 rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                <Wallet className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold">Billing Snapshot</h2>
                <p className="text-xs opacity-60">January 2027</p>
              </div>
            </div>
            <BillingProgressRing
              billed={kpis?.monthlyBilled ?? 0}
              collected={kpis?.monthlyCollected ?? 0}
              due={kpis?.monthlyDue ?? 0}
              percent={kpis?.collectionPercent ?? 0}
            />
          </div>

          {/* Client Growth */}
          <div className="lg:col-span-4 rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] p-6 shadow-sm flex flex-col justify-between">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-500">
                  <TrendingUp className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold">Client Growth</h2>
                  <p className="text-xs opacity-60">Active clients by month</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xl font-extrabold">{data?.growth[data.growth.length - 1]?.activeClients ?? 0}</p>
                <span className="inline-flex rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                  ▲ {data?.growth[data.growth.length - 1]?.delta ?? 0} vs Dec
                </span>
              </div>
            </div>
            <ClientGrowthBarChart data={data?.growth ?? []} />
          </div>
        </div>

        {/* Live Online Card + Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            href="/admin/customers?status=Online"
            className="rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-500 p-5 text-white shadow-md hover:shadow-lg transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20">
                <Wifi className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">
                  Online Users · LIVE
                </p>
                <p className="text-3xl font-extrabold tabular-nums">{kpis?.onlineClients ?? 0}</p>
              </div>
            </div>
            <span className="text-xs font-bold bg-white/20 px-3 py-1 rounded-full">View →</span>
          </Link>

          <Link
            href="/admin/billing"
            className="rounded-2xl bg-gradient-to-r from-[#f5820d] to-[#d96b00] p-5 text-white shadow-md hover:shadow-lg transition flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-orange-100">
                Total Outstanding Due
              </p>
              <p className="text-3xl font-extrabold tabular-nums">{formatBdt(kpis?.totalDue ?? 0)}</p>
            </div>
            <span className="text-xs font-bold bg-white/20 px-3 py-1 rounded-full">
              {kpis?.duesClientCount ?? 0} dues
            </span>
          </Link>

          <Link
            href="/admin/support"
            className="rounded-2xl border border-slate-200/80 bg-[var(--ul-surface)] p-5 shadow-sm hover:border-[#f5820d] transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 text-[#f5820d]">
                <Headphones className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider opacity-60">
                  Support Tokens
                </p>
                <p className="text-3xl font-extrabold tabular-nums">
                  {openTickets} <span className="text-xs font-semibold text-emerald-600">/ {closedTickets} closed</span>
                </p>
              </div>
            </div>
          </Link>
        </div>

        {/* Customer Breakdown Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold">Customers Breakdown</h2>
              <p className="text-xs opacity-60">Where every subscriber stands right now</p>
            </div>
            <Link href="/admin/customers" className="text-xs font-bold text-[#d96b00] hover:underline">
              Open Full Directory →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {customerCards.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.label}
                  href={card.href}
                  className="card-elevated rounded-2xl border border-slate-200/80 bg-[var(--ul-surface)] p-4 flex items-center gap-3.5"
                >
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs opacity-65 font-medium">{card.label}</p>
                    <p className="text-2xl font-extrabold tabular-nums">{card.val}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Last 10 Payments Table */}
        <section className="rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200/60 flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold">Last 10 Payments</h2>
              <p className="text-xs opacity-60">Recent collections across bKash, Nagad, Rocket, TallyPay, SSLCommerz &amp; Cash</p>
            </div>
            <Link href="/admin/billing" className="text-xs font-bold text-[#d96b00] hover:underline">
              View All →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-500/5 uppercase font-bold opacity-65">
                <tr>
                  <th className="px-5 py-3">CID / Code</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Collected By</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Method</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Date Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/50">
                {recentPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-500/5">
                    <td className="px-5 py-3 font-mono font-bold text-[#f5820d]">
                      {p.customerCode} <span className="opacity-50 font-normal">({p.cid})</span>
                    </td>
                    <td className="px-5 py-3 font-semibold">{p.customerName}</td>
                    <td className="px-5 py-3 opacity-80">{p.collectedBy}</td>
                    <td className="px-5 py-3 font-extrabold text-emerald-600">{formatBdt(p.amount)}</td>
                    <td className="px-5 py-3">{p.method}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          p.status === "Pending"
                            ? "bg-amber-100 text-amber-800"
                            : p.status === "Rejected"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-emerald-100 text-emerald-700"
                        }`}
                      >
                        {p.status === "Pending" ? "Pending" : p.status === "Rejected" ? "Not Received" : "Received"}
                      </span>
                    </td>
                    <td className="px-5 py-3 opacity-65">{formatDateTime(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Own Manager Collection Summary */}
        <section className="rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200/60">
            <h2 className="text-base font-extrabold">Own Manager Collection Summary</h2>
            <p className="text-xs opacity-60">Monthly bill collection · January 2027</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-500/5 uppercase font-bold opacity-65">
                <tr>
                  <th className="px-5 py-3">Manager / POP</th>
                  <th className="px-5 py-3">Bill Clients</th>
                  <th className="px-5 py-3">Bill Amount</th>
                  <th className="px-5 py-3">Received Clients</th>
                  <th className="px-5 py-3">Received Amount</th>
                  <th className="px-5 py-3">Collection (%)</th>
                  <th className="px-5 py-3">Dues Clients</th>
                  <th className="px-5 py-3">Dues Amount</th>
                </tr>
              </thead>
              <tbody>
                <tr className="font-semibold">
                  <td className="px-5 py-3.5 font-extrabold text-[#f5820d]">Upright Link</td>
                  <td className="px-5 py-3.5">{kpis?.billedClientCount ?? 0}</td>
                  <td className="px-5 py-3.5">{formatBdt(kpis?.monthlyBilled ?? 0)}</td>
                  <td className="px-5 py-3.5">{kpis?.receivedClientCount ?? 0}</td>
                  <td className="px-5 py-3.5 text-emerald-600">{formatBdt(kpis?.monthlyCollected ?? 0)}</td>
                  <td className="px-5 py-3.5 font-bold">{kpis?.collectionPercent ?? 0}%</td>
                  <td className="px-5 py-3.5">{kpis?.duesClientCount ?? 0}</td>
                  <td className="px-5 py-3.5 text-rose-500">{formatBdt(kpis?.totalDue ?? 0)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
