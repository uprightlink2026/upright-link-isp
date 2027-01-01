"use client";

import React, { useEffect, useState } from "react";
import { MessageSquare, MapPin, CreditCard, Save, Trash2, Plus } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import type { CompanySettings, CoverageZone, DashboardKPIs, SmsLogEntry } from "@/lib/types";
import { formatDateTime } from "@/lib/constants";

export default function AdminSettingsPage() {
  const [kpis, setKpis] = useState<DashboardKPIs>();
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [zones, setZones] = useState<CoverageZone[]>([]);
  const [smsLogs, setSmsLogs] = useState<SmsLogEntry[]>([]);
  const [toast, setToast] = useState("");

  const [smsMode, setSmsMode] = useState<"bulk-expired" | "bulk-due">("bulk-expired");
  const [smsText, setSmsText] = useState(
    "Dear {name}, your Upright Link line {code} has BDT {due} due. Pay online at Quick Pay to stay connected."
  );

  const [newZone, setNewZone] = useState({ name: "", nameBn: "", landmarks: "", availability: "Live Fiber" });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const load = async () => {
    const res = await fetch("/api/state");
    const data = await res.json();
    setKpis(data.kpis);
    setSettings(data.settings);
    setZones(data.zones || []);
    setSmsLogs(data.smsLogs || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings }),
    });
    if (res.ok) {
      notify("Company & portal settings saved.");
      load();
    }
  };

  const handleToggleGateway = async (id: string) => {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toggleGatewayId: id }),
    });
    if (res.ok) {
      notify("Payment gateway updated.");
      load();
    }
  };

  const handleAddZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newZone.name.trim()) return;
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ addZone: newZone }),
    });
    if (res.ok) {
      setNewZone({ name: "", nameBn: "", landmarks: "", availability: "Live Fiber" });
      notify("Coverage zone added & live on website.");
      load();
    }
  };

  const handleRemoveZone = async (id: string) => {
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ removeZoneId: id }),
    });
    notify("Zone removed.");
    load();
  };

  const handleSendSms = async () => {
    const res = await fetch("/api/sms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: smsMode, message: smsText, smsType: "Expiry Reminder" }),
    });
    const data = await res.json();
    if (res.ok) {
      notify(`Sent ${data.sentCount} SMS reminders. Balance: ৳${data.smsBalance}`);
      load();
    }
  };

  return (
    <AdminShell kpis={kpis}>
      <div className="space-y-6">
        {toast ? (
          <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#1e242b] text-white px-4 py-3 text-xs font-bold shadow-xl">
            {toast}
          </div>
        ) : null}

        <div>
          <h1 className="text-2xl font-extrabold">SMS Center, Coverage Zones &amp; Settings</h1>
          <p className="text-xs opacity-60">Configure Upright Link branding, payment gateways, coverage areas, and bulk SMS reminders.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* SMS Center */}
          <div className="rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-[#f5820d]" /> SMS Center
              </h2>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-600">
                Balance: ৳{settings?.smsBalance?.toFixed(2) ?? "0.00"}
              </span>
            </div>
            <div className="flex gap-2 text-xs">
              <button type="button" onClick={() => setSmsMode("bulk-expired")} className={`rounded-xl px-3 py-1.5 font-bold cursor-pointer ${smsMode === "bulk-expired" ? "bg-[#f5820d] text-white" : "border border-slate-200/80"}`}>
                All Expired ({kpis?.expiredClients ?? 0})
              </button>
              <button type="button" onClick={() => setSmsMode("bulk-due")} className={`rounded-xl px-3 py-1.5 font-bold cursor-pointer ${smsMode === "bulk-due" ? "bg-[#f5820d] text-white" : "border border-slate-200/80"}`}>
                All Due ({kpis?.duesClientCount ?? 0})
              </button>
            </div>
            <textarea rows={3} value={smsText} onChange={(e) => setSmsText(e.target.value)} className="w-full rounded-xl border border-slate-200/80 bg-transparent p-3 text-xs outline-none" />
            <button type="button" onClick={handleSendSms} className="w-full rounded-xl bg-[#1e242b] py-2.5 text-xs font-bold text-white hover:bg-[#f5820d] transition cursor-pointer">
              Send Bulk SMS (Demo Log)
            </button>
            <div className="space-y-2 max-h-48 overflow-y-auto pt-2 border-t border-slate-200/50">
              {smsLogs.slice(0, 6).map((s) => (
                <div key={s.id} className="text-[11px] rounded-xl bg-slate-500/5 p-2.5">
                  <div className="flex justify-between font-bold">
                    <span className="text-[#f5820d]">{s.recipientCode} · {s.smsType}</span>
                    <span className="opacity-55">{formatDateTime(s.createdAt)}</span>
                  </div>
                  <p className="opacity-80 mt-0.5">{s.message}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Payment Gateways */}
          <div className="rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] p-6 space-y-4">
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-[#f5820d]" /> Payment Gateways
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(settings?.gateways ?? []).map((gw) => (
                <button
                  key={gw.id}
                  type="button"
                  onClick={() => handleToggleGateway(gw.id)}
                  className="flex items-center justify-between rounded-2xl border border-slate-200/70 p-3 text-left text-xs hover:border-[#f5820d] transition cursor-pointer"
                >
                  <div>
                    <span className="inline-block h-2.5 w-2.5 rounded-full mr-2" style={{ backgroundColor: gw.color }} />
                    <strong>{gw.name}</strong>
                    <p className="text-[10px] opacity-55 mt-0.5">{gw.accountHint}</p>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${gw.enabled ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600"}`}>
                    {gw.enabled ? "ON" : "OFF"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Zones Manager */}
        <div className="rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] p-6 space-y-4">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#f5820d]" /> POP &amp; Coverage Zones
          </h2>
          <form onSubmit={handleAddZone} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
            <input required placeholder="Zone Name (EN)" value={newZone.name} onChange={(e) => setNewZone({ ...newZone, name: e.target.value })} className="rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
            <input placeholder="Zone Name (BN)" value={newZone.nameBn} onChange={(e) => setNewZone({ ...newZone, nameBn: e.target.value })} className="rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
            <input placeholder="Landmarks" value={newZone.landmarks} onChange={(e) => setNewZone({ ...newZone, landmarks: e.target.value })} className="rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
            <button type="submit" className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#f5820d] px-4 py-2 font-bold text-white cursor-pointer">
              <Plus className="h-3.5 w-3.5" /> Add Zone
            </button>
          </form>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {zones.map((z) => (
              <div key={z.id} className="rounded-2xl border border-slate-200/60 p-3.5 flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold">{z.name}</p>
                  <p className="opacity-55">{z.nameBn} · {z.availability}</p>
                </div>
                <button type="button" onClick={() => handleRemoveZone(z.id)} className="text-rose-500 p-1 cursor-pointer" aria-label="Remove zone">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Company Settings */}
        {settings ? (
          <form onSubmit={handleSaveSettings} className="rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] p-6 space-y-4 text-xs">
            <h2 className="text-base font-extrabold">Company &amp; Portal Settings</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="font-bold opacity-65 block mb-1">Brand Name</label>
                <input value={settings.brandName} onChange={(e) => setSettings({ ...settings, brandName: e.target.value })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
              </div>
              <div>
                <label className="font-bold opacity-65 block mb-1">Helpline</label>
                <input value={settings.helpline} onChange={(e) => setSettings({ ...settings, helpline: e.target.value })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
              </div>
              <div>
                <label className="font-bold opacity-65 block mb-1">Public Email</label>
                <input value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
              </div>
              <div>
                <label className="font-bold opacity-65 block mb-1">POP Contact</label>
                <input value={settings.popContact} onChange={(e) => setSettings({ ...settings, popContact: e.target.value })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
              </div>
              <div>
                <label className="font-bold opacity-65 block mb-1">Customer Code Prefix</label>
                <input value={settings.customerCodePrefix} onChange={(e) => setSettings({ ...settings, customerCodePrefix: e.target.value })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
              </div>
              <div>
                <label className="font-bold opacity-65 block mb-1">Expiry Reminder (days)</label>
                <input type="number" value={settings.expiryReminderDays} onChange={(e) => setSettings({ ...settings, expiryReminderDays: Number(e.target.value) })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2" />
              </div>
            </div>
            <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#f5820d] px-5 py-2.5 font-bold text-white cursor-pointer">
              <Save className="h-4 w-4" /> Save Settings
            </button>
          </form>
        ) : null}
      </div>
    </AdminShell>
  );
}
