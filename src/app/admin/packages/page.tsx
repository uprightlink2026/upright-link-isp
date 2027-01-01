"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Edit3, X, Package as PackageIcon } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import type { DashboardKPIs, PackagePlan } from "@/lib/types";
import { formatBdt } from "@/lib/constants";
import { authFetch } from "@/lib/auth";

export default function AdminPackagesPage() {
  const [packages, setPackages] = useState<PackagePlan[]>([]);
  const [kpis, setKpis] = useState<DashboardKPIs>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PackagePlan | null>(null);
  const [msg, setMsg] = useState("");
  const [form, setForm] = useState({
    name: "",
    displayName: "",
    speedMbps: 30,
    bdixSpeedMbps: 100,
    monthlyPrice: 900,
    otcFee: 500,
    type: "Home" as "Home" | "Corporate",
    popular: false,
    staticIpAvailable: false,
    tagline: "Fast fiber broadband for everyday use.",
  });

  const load = async () => {
    const res = await fetch("/api/state");
    const data = await res.json();
    setPackages(data.packages || []);
    setKpis(data.kpis);
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      name: "UPRIGHT-30Mbps",
      displayName: "Speed Boost 30",
      speedMbps: 30,
      bdixSpeedMbps: 100,
      monthlyPrice: 950,
      otcFee: 500,
      type: "Home",
      popular: false,
      staticIpAvailable: false,
      tagline: "Fast fiber broadband for families and streaming.",
    });
    setModalOpen(true);
  };

  const openEdit = (p: PackagePlan) => {
    setEditing(p);
    setForm({
      name: p.name,
      displayName: p.displayName,
      speedMbps: p.speedMbps,
      bdixSpeedMbps: p.bdixSpeedMbps,
      monthlyPrice: p.monthlyPrice,
      otcFee: p.otcFee,
      type: p.type,
      popular: Boolean(p.popular),
      staticIpAvailable: p.staticIpAvailable,
      tagline: p.tagline,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editing ? `/api/packages/${editing.id}` : "/api/packages";
    const method = editing ? "PATCH" : "POST";
    const res = await authFetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setModalOpen(false);
      setMsg(editing ? "Package updated & synced to public site." : "New package added & live on public site.");
      setTimeout(() => setMsg(""), 3000);
      load();
    } else {
      const data = await res.json().catch(() => ({}));
      setMsg(data.error || "Admin permission required to edit packages.");
      setTimeout(() => setMsg(""), 3500);
    }
  };

  const handleDelete = async (id: string) => {
    const res = await authFetch(`/api/packages/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setMsg(data.error || "Cannot delete package.");
    } else {
      setMsg("Package deleted.");
      load();
    }
    setTimeout(() => setMsg(""), 3000);
  };

  return (
    <AdminShell kpis={kpis}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold">Packages Manager</h1>
            <p className="text-xs opacity-60">Changes here reflect live on the public Home &amp; Packages pages.</p>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5820d] px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Package
          </button>
        </div>

        {msg ? (
          <div className="rounded-xl bg-orange-50 border border-orange-200 px-4 py-2.5 text-xs font-bold text-[#d96b00]">
            {msg}
          </div>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {packages.map((p) => {
            const estRev = (p.subscriberCount ?? 0) * p.monthlyPrice;
            return (
              <div key={p.id} className="rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] p-5 shadow-sm flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-full bg-orange-500/15 px-2.5 py-0.5 text-[10px] font-bold text-[#f5820d]">
                      {p.type}
                    </span>
                    <PackageIcon className="h-4 w-4 opacity-40" />
                  </div>
                  <h2 className="mt-3 text-lg font-extrabold">{p.displayName}</h2>
                  <p className="text-xs opacity-55">{p.name}</p>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-[#f5820d]">{p.speedMbps} Mbps</span>
                    <span className="text-sm font-bold">{formatBdt(p.monthlyPrice)}/mo</span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs rounded-2xl bg-slate-500/5 p-3">
                    <div>
                      <span className="opacity-55 block">Subscribers</span>
                      <strong className="text-sm">{p.subscriberCount ?? 0}</strong>
                    </div>
                    <div>
                      <span className="opacity-55 block">Est. MRR</span>
                      <strong className="text-sm text-emerald-600">{formatBdt(estRev)}</strong>
                    </div>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200/80 py-2 text-xs font-bold hover:border-[#f5820d] cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="rounded-xl border border-rose-200 px-3 py-2 text-rose-500 hover:bg-rose-50 cursor-pointer"
                    aria-label="Delete package"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleSave} className="w-full max-w-md rounded-3xl bg-[var(--ul-surface)] p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">{editing ? "Edit Package" : "New Package"}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <input required placeholder="Package Code (e.g. UPRIGHT-30Mbps)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5" />
            <input required placeholder="Display Name" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5" />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="opacity-65 font-bold block mb-1">Speed (Mbps)</label>
                <input type="number" required value={form.speedMbps} onChange={(e) => setForm({ ...form, speedMbps: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
              </div>
              <div>
                <label className="opacity-65 font-bold block mb-1">Monthly Price (৳)</label>
                <input type="number" required value={form.monthlyPrice} onChange={(e) => setForm({ ...form, monthlyPrice: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
              </div>
              <div>
                <label className="opacity-65 font-bold block mb-1">BDIX Speed</label>
                <input type="number" value={form.bdixSpeedMbps} onChange={(e) => setForm({ ...form, bdixSpeedMbps: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
              </div>
              <div>
                <label className="opacity-65 font-bold block mb-1">OTC Setup Fee</label>
                <input type="number" value={form.otcFee} onChange={(e) => setForm({ ...form, otcFee: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
              </div>
            </div>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as "Home" | "Corporate" })} className="w-full rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-3 py-2.5">
              <option value="Home">Home</option>
              <option value="Corporate">Corporate</option>
            </select>
            <div className="flex items-center gap-4 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.popular} onChange={(e) => setForm({ ...form, popular: e.target.checked })} />
                Mark Popular
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.staticIpAvailable} onChange={(e) => setForm({ ...form, staticIpAvailable: e.target.checked })} />
                Static IP Ready
              </label>
            </div>
            <button type="submit" className="w-full rounded-xl bg-[#f5820d] py-3 text-sm font-bold text-white cursor-pointer">
              Save Package
            </button>
          </form>
        </div>
      ) : null}
    </AdminShell>
  );
}
