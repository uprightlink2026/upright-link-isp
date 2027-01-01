"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  UserPlus,
  Download,
  Upload,
  CalendarPlus,
  RefreshCw,
  Wifi,
  WifiOff,
  X,
  CreditCard,
  Activity,
  CheckCircle2,
  XCircle,
  MessageSquare,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { ReceiptModal } from "@/components/ReceiptModal";
import type {
  ConnectionRequest,
  CoverageZone,
  Customer,
  DashboardKPIs,
  PackagePlan,
  PaymentMethod,
  PaymentRecord,
} from "@/lib/types";
import { STATUS_COLORS, formatBdt, formatDateShort } from "@/lib/constants";
import { authFetch } from "@/lib/auth";

function CustomersInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const searchParamsKey = searchParams.toString();
  const initialTab = searchParams.get("tab") === "requests" ? "requests" : "customers";
  const initialStatus = searchParams.get("status") || "All";
  const initialQuery = searchParams.get("q") || "";
  const openAddParam = searchParams.get("add") === "1";

  const [tab, setTab] = useState<"customers" | "requests">(initialTab);
  const [kpis, setKpis] = useState<DashboardKPIs>();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [packages, setPackages] = useState<PackagePlan[]>([]);
  const [zones, setZones] = useState<CoverageZone[]>([]);
  const [requests, setRequests] = useState<ConnectionRequest[]>([]);

  // Filters
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [search, setSearch] = useState(initialQuery);
  const [packageFilter, setPackageFilter] = useState("All");
  const [cableFilter, setCableFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [accountsFilter, setAccountsFilter] = useState("All");
  const [zoneFilter, setZoneFilter] = useState("All");
  const [staticOnly, setStaticOnly] = useState(false);

  // Modals / Drawer
  const [selected, setSelected] = useState<Customer | null>(null);
  const [pingResult, setPingResult] = useState("");
  const [showAdd, setShowAdd] = useState(openAddParam);
  const [showBulk, setShowBulk] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [importText, setImportText] = useState(
    "fullName,phone,packageName,zone,dueAmount\nDemo Import User,01700-990011,UPRIGHT-25Mbps,Sector 7 Main Road,0"
  );
  const [bulkDays, setBulkDays] = useState(3);
  const [bulkTarget, setBulkTarget] = useState("Expired");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("Cash");
  const [receipt, setReceipt] = useState<PaymentRecord | null>(null);
  const [toast, setToast] = useState("");

  const [newForm, setNewForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    packageId: "pkg-25",
    customerType: "Home",
    cableType: "Fiber Optic",
    zone: "Sector 7 Main Road",
    buildingName: "",
    address: "",
    boxName: "TJ-01",
    billingCycle: 1,
    staticIp: "",
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const loadMeta = useCallback(async () => {
    const [st, rq] = await Promise.all([
      fetch("/api/state").then((r) => r.json()),
      authFetch("/api/requests").then((r) => r.json()),
    ]);
    setKpis(st.kpis);
    setPackages(st.packages || []);
    setZones(st.zones || []);
    setRequests(rq.requests || []);
  }, []);

  const loadCustomers = useCallback(async () => {
    const qs = new URLSearchParams();
    if (statusFilter !== "All") qs.set("status", statusFilter);
    if (search.trim()) qs.set("search", search.trim());
    if (packageFilter !== "All") qs.set("packageId", packageFilter);
    if (cableFilter !== "All") qs.set("cableType", cableFilter);
    if (typeFilter !== "All") qs.set("customerType", typeFilter);
    if (accountsFilter !== "All") qs.set("accountsStatus", accountsFilter);
    if (zoneFilter !== "All") qs.set("zone", zoneFilter);
    if (staticOnly) qs.set("staticIpOnly", "true");
    const res = await authFetch(`/api/customers?${qs.toString()}`);
    const data = await res.json();
    setCustomers(data.customers || []);
  }, [statusFilter, search, packageFilter, cableFilter, typeFilter, accountsFilter, zoneFilter, staticOnly]);

  useEffect(() => {
    const params = new URLSearchParams(searchParamsKey);
    const nextTab = params.get("tab") === "requests" ? "requests" : "customers";
    const nextStatus = params.get("status") || "All";
    const nextQuery = params.get("q") || "";
    const nextAdd = params.get("add") === "1";
    setTab(nextTab);
    setStatusFilter(nextStatus);
    setSearch(nextQuery);
    setShowAdd(nextAdd);
    setPackageFilter("All");
    setCableFilter("All");
    setTypeFilter("All");
    setAccountsFilter("All");
    setZoneFilter("All");
    setStaticOnly(false);
  }, [searchParamsKey]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newForm),
    });
    const data = await res.json();
    if (res.ok) {
      setShowAdd(false);
      setNewForm({ ...newForm, fullName: "", phone: "", email: "", address: "", buildingName: "", staticIp: "" });
      notify(`Created customer ${data.customer.code} (${data.customer.fullName})`);
      loadCustomers();
      loadMeta();
    }
  };

  const handleCustomerPatch = async (id: string, payload: Record<string, unknown>, msg: string) => {
    const res = await authFetch(`/api/customers/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.ok) {
      setSelected(data.customer);
      notify(msg);
      loadCustomers();
      loadMeta();
    }
  };

  const handleCollectPayment = async (c: Customer) => {
    const amount = c.dueAmount > 0 ? c.dueAmount : c.monthlyFee || 500;
    const res = await authFetch("/api/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: c.id,
        amount,
        method: payMethod,
        source: "Admin Desk",
        collectedBy: "Admin Panel",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setReceipt(data.payment);
      setSelected(data.customer);
      notify(`Payment ${formatBdt(amount)} recorded for ${c.code}`);
      loadCustomers();
      loadMeta();
    }
  };

  const handleBulkExtend = async () => {
    const res = await authFetch("/api/customers/bulk-extend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target: bulkTarget, days: bulkDays }),
    });
    const data = await res.json();
    if (res.ok) {
      setShowBulk(false);
      notify(`Extended ${data.updatedCount} ${bulkTarget} customers by ${bulkDays} days`);
      loadCustomers();
      loadMeta();
    }
  };

  const handleCsvExport = () => {
    const headers = [
      "CID", "Code", "Username", "Name", "Phone", "Email", "Zone", "Building", "Box",
      "Package", "MonthlyFee", "Type", "Cable", "Status", "Online", "BillingCycle",
      "ExpiryDate", "DueAmount", "AdvanceAmount", "StaticIP", "MAC",
    ];
    const csvRows = [
      headers.join(","),
      ...customers.map((c) =>
        [
          c.cid, c.code, c.username, `"${c.fullName}"`, c.phone, c.email,
          `"${c.zone}"`, `"${c.buildingName}"`, c.boxName, c.packageName,
          c.monthlyFee, c.customerType, c.cableType, c.status, c.isOnline,
          c.billingCycle, c.expiryDate, c.dueAmount, c.advanceAmount, c.staticIp, c.macAddress,
        ].join(",")
      ),
    ];
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "upright-link-customers-export.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported customer CSV (BTRC / Backup format)");
  };

  const handleCsvImport = async () => {
    const lines = importText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      notify("Please paste header + at least 1 customer row.");
      return;
    }
    const headers = lines[0].split(",").map((h) => h.trim());
    const rows = lines.slice(1).map((line) => {
      const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      const obj: Record<string, string> = {};
      headers.forEach((h, i) => {
        obj[h] = cols[i] ?? "";
      });
      return obj;
    });

    const res = await authFetch("/api/customers/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rows }),
    });
    const data = await res.json();
    if (res.ok) {
      setShowImport(false);
      notify(`Imported ${data.importedCount} customers successfully`);
      loadCustomers();
      loadMeta();
    }
  };

  const handleRequestAction = async (id: string, status: "Approved" | "Rejected" | "Scheduled") => {
    const res = await authFetch(`/api/requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok) {
      if (data.createdCustomer) {
        notify(`Approved! Created customer ${data.createdCustomer.code}`);
      } else {
        notify(`Request updated to ${status}`);
      }
      loadMeta();
      loadCustomers();
    }
  };

  const pendingReqCount = requests.filter((r) => r.status === "Pending" || r.status === "Scheduled").length;

  return (
    <AdminShell kpis={kpis}>
      <div className="space-y-5">
        {toast ? (
          <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#1e242b] text-white px-4 py-3 text-xs font-bold shadow-xl border border-orange-500/40">
            {toast}
          </div>
        ) : null}

        {/* Top header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">Customers &amp; Leads</h1>
            <p className="text-xs opacity-60">
              Full subscriber directory, metadata filters, CSV import/export, and website connection requests.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowImport(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[var(--ul-surface)] px-3 py-2 text-xs font-bold hover:border-[#f5820d] transition cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-sky-500" /> Import CSV
            </button>
            <button
              type="button"
              onClick={handleCsvExport}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[var(--ul-surface)] px-3 py-2 text-xs font-bold hover:border-[#f5820d] transition cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-emerald-500" /> Export CSV
            </button>
            <button
              type="button"
              onClick={() => setShowBulk(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-[var(--ul-surface)] px-3 py-2 text-xs font-bold hover:border-[#f5820d] transition cursor-pointer"
            >
              <CalendarPlus className="h-3.5 w-3.5 text-purple-500" /> Bulk Extend
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5820d] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#d96b00] transition cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" /> Add Customer
            </button>
          </div>
        </div>

        {/* Main Tab Switch */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("customers")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              tab === "customers" ? "bg-[#f5820d] text-white" : "bg-[var(--ul-surface)] border border-slate-200/70"
            }`}
          >
            Subscribers ({customers.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("requests")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
              tab === "requests" ? "bg-[#f5820d] text-white" : "bg-[var(--ul-surface)] border border-slate-200/70"
            }`}
          >
            Connection Requests ({pendingReqCount} pending)
          </button>
        </div>

        {tab === "customers" ? (
          <>
            {/* Status Filter Pills */}
            <div className="flex flex-wrap gap-1.5">
              {["All", "Online", "Offline", "Active", "Expired", "Deactive", "Disabled", "Free", "Left"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    setStatusFilter(st);
                    router.replace(
                      st === "All"
                        ? "/admin/customers"
                        : `/admin/customers?status=${encodeURIComponent(st)}`
                    );
                  }}
                  className={`rounded-full px-3.5 py-1 text-xs font-bold transition cursor-pointer ${
                    statusFilter === st
                      ? st === "Online"
                        ? "bg-emerald-600 text-white"
                        : st === "Offline"
                        ? "bg-rose-600 text-white"
                        : "bg-[#1e242b] text-white"
                      : "bg-[var(--ul-surface)] border border-slate-200/70 opacity-80 hover:opacity-100"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Multi-filter Search Bar */}
            <div className="rounded-2xl border border-slate-200/80 bg-[var(--ul-surface)] p-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 text-xs">
              <div className="col-span-2 relative">
                <Search className="h-3.5 w-3.5 opacity-45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="CID, UP code, name, phone, box, IP..."
                  className="w-full rounded-xl border border-slate-200/80 bg-transparent pl-8 pr-3 py-2 outline-none focus:border-[#f5820d]"
                />
              </div>
              <select
                value={packageFilter}
                onChange={(e) => setPackageFilter(e.target.value)}
                className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-2.5 py-2 outline-none"
              >
                <option value="All">All Packages</option>
                {packages.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <select
                value={zoneFilter}
                onChange={(e) => setZoneFilter(e.target.value)}
                className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-2.5 py-2 outline-none"
              >
                <option value="All">All Zones</option>
                {zones.map((z) => (
                  <option key={z.id} value={z.name}>{z.name}</option>
                ))}
              </select>
              <select
                value={cableFilter}
                onChange={(e) => setCableFilter(e.target.value)}
                className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-2.5 py-2 outline-none"
              >
                <option value="All">All Cables</option>
                <option value="Fiber Optic">Fiber Optic</option>
                <option value="Cat 6">Cat 6</option>
                <option value="Cat 5">Cat 5</option>
              </select>
              <select
                value={accountsFilter}
                onChange={(e) => setAccountsFilter(e.target.value)}
                className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-2.5 py-2 outline-none"
              >
                <option value="All">Account Balance</option>
                <option value="With Due">With Due</option>
                <option value="Without Due">Without Due</option>
                <option value="With Advance">With Advance</option>
              </select>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-2.5 py-2 outline-none"
              >
                <option value="All">Home &amp; Corporate</option>
                <option value="Home">Home</option>
                <option value="Corporate">Corporate</option>
              </select>
              <label className="col-span-2 sm:col-span-1 flex items-center gap-2 px-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={staticOnly}
                  onChange={(e) => setStaticOnly(e.target.checked)}
                />
                Static IP Only
              </label>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("All");
                  setSearch("");
                  setPackageFilter("All");
                  setCableFilter("All");
                  setTypeFilter("All");
                  setAccountsFilter("All");
                  setZoneFilter("All");
                  setStaticOnly(false);
                }}
                className="rounded-xl border border-slate-200/80 px-3 py-2 font-bold hover:border-[#f5820d] cursor-pointer"
              >
                Reset Filters
              </button>
            </div>

            {/* Mobile Card View (no side-scroll!) */}
            <div className="md:hidden grid grid-cols-1 gap-3">
              {customers.map((c) => {
                const sc = STATUS_COLORS[c.status] ?? STATUS_COLORS.Active;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelected(c);
                      setPingResult("");
                    }}
                    className="w-full text-left rounded-2xl border border-slate-200/80 bg-[var(--ul-surface)] p-4 shadow-sm space-y-2.5 active:scale-[0.99] transition cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono text-[11px] font-extrabold text-[#f5820d]">
                          {c.code} · CID {c.cid}
                        </span>
                        <h3 className="text-base font-extrabold truncate">{c.fullName}</h3>
                        <p className="text-[11px] opacity-60 truncate">{c.phone} · {c.zone}</p>
                      </div>
                      <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${sc.bg} ${sc.text}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${sc.dot}`} />
                        {c.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/50 text-xs">
                      <span className="font-semibold opacity-80">{c.packageName}</span>
                      <span className={`font-extrabold ${c.dueAmount > 0 ? "text-rose-500" : "text-emerald-600"}`}>
                        {c.dueAmount > 0 ? `Due ${formatBdt(c.dueAmount)}` : "Paid"}
                      </span>
                    </div>
                    <p className="text-[10px] font-bold text-[#d96b00]">Tap card for full profile &amp; billing →</p>
                  </button>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-500/5 uppercase font-bold opacity-65">
                    <tr>
                      <th className="px-4 py-3">CID / Code</th>
                      <th className="px-4 py-3">Subscriber</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Package</th>
                      <th className="px-4 py-3">Zone / Box</th>
                      <th className="px-4 py-3">Expiry</th>
                      <th className="px-4 py-3">Due / Adv</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/50">
                    {customers.map((c) => {
                      const sc = STATUS_COLORS[c.status] ?? STATUS_COLORS.Active;
                      return (
                        <tr key={c.id} className="hover:bg-slate-500/5">
                          <td className="px-4 py-3">
                            <div className="font-mono font-extrabold text-[#f5820d]">{c.code}</div>
                            <div className="opacity-50">CID {c.cid} · {c.username}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold">{c.fullName}</div>
                            <div className="opacity-60">{c.phone} · {c.customerType}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold ${sc.bg} ${sc.text}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${sc.dot}`} />
                                {c.status}
                              </span>
                              <span title={c.isOnline ? "Online" : "Offline"}>
                                {c.isOnline ? (
                                  <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                                ) : (
                                  <WifiOff className="h-3.5 w-3.5 text-rose-400" />
                                )}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-bold">{c.packageName}</div>
                            <div className="opacity-60">{c.cableType} · {formatBdt(c.monthlyFee)}</div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-medium">{c.zone}</div>
                            <div className="opacity-50">{c.boxName} · Cycle {c.billingCycle}</div>
                          </td>
                          <td className="px-4 py-3 font-medium">{formatDateShort(c.expiryDate)}</td>
                          <td className="px-4 py-3">
                            <div className={`font-extrabold ${c.dueAmount > 0 ? "text-rose-500" : "text-emerald-600"}`}>
                              {c.dueAmount > 0 ? `Due ${formatBdt(c.dueAmount)}` : "Paid"}
                            </div>
                            {c.advanceAmount > 0 ? (
                              <div className="text-sky-500 font-semibold">Adv {formatBdt(c.advanceAmount)}</div>
                            ) : null}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelected(c);
                                setPingResult("");
                              }}
                              className="rounded-lg bg-[#1e242b] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#f5820d] transition cursor-pointer"
                            >
                              Details
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          /* Pending Connection Requests Tab */
          <>
            <div className="md:hidden grid grid-cols-1 gap-3">
              {requests.map((r) => (
                <div key={r.id} className="rounded-2xl border border-slate-200/80 bg-[var(--ul-surface)] p-4 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-[#f5820d]">{r.trackingCode}</span>
                      <h3 className="text-sm font-extrabold">{r.fullName}</h3>
                      <p className="opacity-60">{r.phone} · {r.zone}</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${r.status === "Approved" ? "bg-emerald-100 text-emerald-700" : r.status === "Rejected" ? "bg-rose-100 text-rose-700" : "bg-orange-100 text-[#d96b00]"}`}>
                      {r.status}
                    </span>
                  </div>
                  <p className="opacity-75">{r.packageName} ({formatBdt(r.monthlyFee)}/mo) · {r.address}</p>
                  {r.status !== "Approved" && r.status !== "Rejected" ? (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => handleRequestAction(r.id, "Approved")} className="flex-1 rounded-xl bg-emerald-600 py-2 font-bold text-white cursor-pointer">Approve</button>
                      <button type="button" onClick={() => handleRequestAction(r.id, "Rejected")} className="flex-1 rounded-xl bg-rose-500/15 py-2 font-bold text-rose-600 cursor-pointer">Reject</button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
            <div className="hidden md:block rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-500/5 uppercase font-bold opacity-65">
                  <tr>
                    <th className="px-5 py-3">Tracking</th>
                    <th className="px-5 py-3">Applicant</th>
                    <th className="px-5 py-3">Package / Cable</th>
                    <th className="px-5 py-3">Zone / Address</th>
                    <th className="px-5 py-3">Slot</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/50">
                  {requests.map((r) => (
                    <tr key={r.id}>
                      <td className="px-5 py-3.5 font-mono font-bold text-[#f5820d]">{r.trackingCode}</td>
                      <td className="px-5 py-3.5">
                        <div className="font-bold">{r.fullName}</div>
                        <div className="opacity-60">{r.phone} · {r.customerType}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="font-bold">{r.packageName}</div>
                        <div className="opacity-60">{r.cableType} · {formatBdt(r.monthlyFee)}/mo</div>
                      </td>
                      <td className="px-5 py-3.5 max-w-[220px]">
                        <div className="font-semibold">{r.zone}</div>
                        <div className="opacity-60 truncate">{r.address}</div>
                      </td>
                      <td className="px-5 py-3.5">{r.preferredSlot}</td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-bold ${
                            r.status === "Approved"
                              ? "bg-emerald-100 text-emerald-700"
                              : r.status === "Rejected"
                              ? "bg-rose-100 text-rose-700"
                              : "bg-orange-100 text-[#d96b00]"
                          }`}
                        >
                          {r.status}
                          {r.createdCustomerCode ? ` → ${r.createdCustomerCode}` : ""}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                        {r.status !== "Approved" && r.status !== "Rejected" ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRequestAction(r.id, "Approved")}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRequestAction(r.id, "Rejected")}
                              className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 hover:bg-rose-500/25 cursor-pointer"
                            >
                              <XCircle className="h-3.5 w-3.5" /> Reject
                            </button>
                          </>
                        ) : (
                          <span className="opacity-50">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          </>
        )}
      </div>

      {/* 360° Customer Details Drawer */}
      {selected ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm">
          <div className="animate-slide-in-right w-full max-w-lg h-full bg-[var(--ul-surface)] text-[var(--ul-text)] overflow-y-auto p-6 shadow-2xl border-l border-slate-200/50 space-y-5">
            <div className="flex items-start justify-between border-b border-slate-200/50 pb-4">
              <div>
                <span className="font-mono text-xs font-extrabold text-[#f5820d]">
                  {selected.code} · CID {selected.cid}
                </span>
                <h2 className="text-xl font-extrabold">{selected.fullName}</h2>
                <p className="text-xs opacity-65">{selected.phone} · {selected.address}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg p-1.5 hover:bg-slate-500/10 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleCustomerPatch(selected.id, { action: "syncMikrotik" }, `Synced ${selected.code} with MikroTik`)}
                className="flex flex-col items-center gap-1 rounded-xl border border-slate-200/80 p-2.5 font-bold hover:border-[#f5820d] cursor-pointer"
              >
                <RefreshCw className="h-4 w-4 text-sky-500" /> Sync
              </button>
              <button
                type="button"
                onClick={() => handleCustomerPatch(selected.id, { action: "toggleOnline" }, `Toggled live status for ${selected.code}`)}
                className="flex flex-col items-center gap-1 rounded-xl border border-slate-200/80 p-2.5 font-bold hover:border-[#f5820d] cursor-pointer"
              >
                {selected.isOnline ? <Wifi className="h-4 w-4 text-emerald-500" /> : <WifiOff className="h-4 w-4 text-rose-500" />}
                {selected.isOnline ? "Disconnect" : "Reconnect"}
              </button>
              <button
                type="button"
                onClick={() =>
                  setPingResult(`PING ${selected.assignedIp}: 4 packets transmitted, 0% loss, avg ${selected.isOnline ? "4ms" : "TIMEOUT"}`)
                }
                className="flex flex-col items-center gap-1 rounded-xl border border-slate-200/80 p-2.5 font-bold hover:border-[#f5820d] cursor-pointer"
              >
                <Activity className="h-4 w-4 text-[#f5820d]" /> Ping Test
              </button>
            </div>

            {pingResult ? (
              <div className="rounded-xl bg-slate-900 text-emerald-400 font-mono text-[11px] p-3">
                {pingResult}
              </div>
            ) : null}

            {/* Billing Box */}
            <div className="rounded-2xl bg-slate-500/5 border border-slate-200/50 p-4 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="opacity-70">Due Balance</span>
                <span className={`text-xl font-extrabold ${selected.dueAmount > 0 ? "text-rose-500" : "text-emerald-600"}`}>
                  {formatBdt(selected.dueAmount)}
                </span>
              </div>
              <div className="flex gap-2">
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-2.5 py-2 text-xs font-semibold outline-none"
                >
                  <option value="Cash">Cash</option>
                  <option value="bKash Send Money">bKash</option>
                  <option value="Nagad Send Money">Nagad</option>
                  <option value="Rocket">Rocket</option>
                  <option value="TallyPay QR">TallyPay QR</option>
                </select>
                <button
                  type="button"
                  onClick={() => handleCollectPayment(selected)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  <CreditCard className="h-4 w-4" /> Collect Payment
                </button>
              </div>
            </div>

            {/* Package / Status / Expiry */}
            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block opacity-65 font-bold mb-1">Change Package</label>
                  <select
                    value={selected.packageId}
                    onChange={(e) =>
                      handleCustomerPatch(selected.id, { packageId: e.target.value }, `Updated package for ${selected.code}`)
                    }
                    className="w-full rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-2.5 py-2 font-semibold"
                  >
                    {packages.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} ({formatBdt(p.monthlyPrice)})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block opacity-65 font-bold mb-1">Status</label>
                  <select
                    value={selected.status}
                    onChange={(e) =>
                      handleCustomerPatch(selected.id, { status: e.target.value }, `Status changed to ${e.target.value}`)
                    }
                    className="w-full rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-2.5 py-2 font-semibold"
                  >
                    {["Active", "Expired", "Deactive", "Disabled", "Free", "Pending", "Left"].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200/60 px-3.5 py-2.5">
                <span>Expiry: <strong>{formatDateShort(selected.expiryDate)}</strong> (Extended {selected.extendedDays}d)</span>
                <button
                  type="button"
                  onClick={() =>
                    handleCustomerPatch(selected.id, { action: "extendDays", days: 3 }, `Extended ${selected.code} by +3 days`)
                  }
                  className="rounded-lg bg-orange-500/15 px-2.5 py-1 font-bold text-[#f5820d] cursor-pointer"
                >
                  +3 Days
                </button>
              </div>
            </div>

            {/* Technical & Metadata */}
            <div className="rounded-2xl border border-slate-200/60 p-4 grid grid-cols-2 gap-y-2.5 gap-x-3 text-xs">
              <div><span className="opacity-55 block">Zone / Building</span><strong>{selected.zone}</strong></div>
              <div><span className="opacity-55 block">Box / Cable</span><strong>{selected.boxName} · {selected.cableType}</strong></div>
              <div><span className="opacity-55 block">Assigned IP</span><strong className="font-mono">{selected.assignedIp}</strong></div>
              <div><span className="opacity-55 block">Static IP</span><strong className="font-mono">{selected.staticIp || "Dynamic"}</strong></div>
              <div><span className="opacity-55 block">MAC Address</span><strong className="font-mono">{selected.macAddress}</strong></div>
              <div><span className="opacity-55 block">Billing Cycle</span><strong>Day {selected.billingCycle}</strong></div>
              <div><span className="opacity-55 block">Download / Upload</span><strong>{selected.downloadGb} GB / {selected.uploadGb} GB</strong></div>
              <div><span className="opacity-55 block">Technician</span><strong>{selected.technicianName}</strong></div>
            </div>

            <a
              href={`https://wa.me/${selected.phone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-white hover:bg-emerald-600"
            >
              <MessageSquare className="h-4 w-4" /> Message on WhatsApp
            </a>
          </div>
        </div>
      ) : null}

      {/* Add Customer Modal */}
      {showAdd ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleAddCustomer} className="w-full max-w-lg rounded-3xl bg-[var(--ul-surface)] p-6 shadow-2xl border border-slate-200/50 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Add New Subscriber</h2>
              <button type="button" onClick={() => setShowAdd(false)} className="cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <input required placeholder="Full Name *" value={newForm.fullName} onChange={(e) => setNewForm({ ...newForm, fullName: e.target.value })} className="col-span-2 rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5 outline-none" />
              <input required placeholder="Mobile Number *" value={newForm.phone} onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })} className="rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5 outline-none" />
              <select value={newForm.packageId} onChange={(e) => setNewForm({ ...newForm, packageId: e.target.value })} className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-3 py-2.5">
                {packages.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              <select value={newForm.zone} onChange={(e) => setNewForm({ ...newForm, zone: e.target.value })} className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-3 py-2.5">
                {zones.map((z) => <option key={z.id} value={z.name}>{z.name}</option>)}
              </select>
              <select value={newForm.cableType} onChange={(e) => setNewForm({ ...newForm, cableType: e.target.value })} className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-3 py-2.5">
                <option value="Fiber Optic">Fiber Optic</option>
                <option value="Cat 6">Cat 6</option>
                <option value="Cat 5">Cat 5</option>
              </select>
              <input placeholder="Building Name" value={newForm.buildingName} onChange={(e) => setNewForm({ ...newForm, buildingName: e.target.value })} className="rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5 outline-none" />
              <input placeholder="Box (e.g. TJ-02)" value={newForm.boxName} onChange={(e) => setNewForm({ ...newForm, boxName: e.target.value })} className="rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5 outline-none" />
              <input placeholder="Full Address" value={newForm.address} onChange={(e) => setNewForm({ ...newForm, address: e.target.value })} className="col-span-2 rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5 outline-none" />
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#f5820d] py-3 text-sm font-bold text-white cursor-pointer">
              Save Customer
            </button>
          </form>
        </div>
      ) : null}

      {/* Bulk Extend Modal */}
      {showBulk ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl bg-[var(--ul-surface)] p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-extrabold">Bulk Expiry Date Extend</h2>
            <select value={bulkTarget} onChange={(e) => setBulkTarget(e.target.value)} className="w-full rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-3 py-2.5 text-sm">
              <option value="Expired">All Expired Customers</option>
              <option value="Active">All Active Customers</option>
              <option value="All">Active + Expired</option>
            </select>
            <input type="number" min={1} max={60} value={bulkDays} onChange={(e) => setBulkDays(Number(e.target.value))} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5 text-sm" />
            <div className="flex gap-2">
              <button type="button" onClick={handleBulkExtend} className="flex-1 rounded-xl bg-[#f5820d] py-2.5 text-sm font-bold text-white cursor-pointer">Extend +{bulkDays}d</button>
              <button type="button" onClick={() => setShowBulk(false)} className="rounded-xl border border-slate-200/80 px-4 py-2.5 text-sm font-semibold cursor-pointer">Cancel</button>
            </div>
          </div>
        </div>
      ) : null}

      {/* CSV Client Import Modal */}
      {showImport ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-3xl bg-[var(--ul-surface)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Bulk Client Import (CSV)</h2>
              <button type="button" onClick={() => setShowImport(false)} className="cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <p className="text-xs opacity-70">
              Paste your exported CSV rows (e.g. from YetFix BTRC/Client Export) with header columns like <code>fullName,phone,packageName,zone,dueAmount,expiryDate,staticIp</code>.
            </p>
            <textarea
              rows={6}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="w-full rounded-xl border border-slate-200/80 bg-transparent p-3 font-mono text-xs outline-none"
            />
            <div className="flex gap-2">
              <button type="button" onClick={handleCsvImport} className="flex-1 rounded-xl bg-[#f5820d] py-2.5 text-sm font-bold text-white cursor-pointer">
                Import Customers
              </button>
              <button type="button" onClick={() => setShowImport(false)} className="rounded-xl border border-slate-200/80 px-4 py-2.5 text-sm font-semibold cursor-pointer">Cancel</button>
            </div>
          </div>
        </div>
      ) : null}

      <ReceiptModal payment={receipt} onClose={() => setReceipt(null)} />
    </AdminShell>
  );
}

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Loading customers...</div>}>
      <CustomersInner />
    </Suspense>
  );
}
