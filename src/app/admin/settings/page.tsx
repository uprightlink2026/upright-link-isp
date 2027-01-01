"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  MessageSquare,
  MapPin,
  CreditCard,
  Save,
  Trash2,
  Plus,
  UserCog,
  ShieldCheck,
  Shield,
  KeyRound,
  UserPlus,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { AdminShell, useAdminUser } from "@/components/AdminShell";
import type {
  AuthRole,
  AuthUser,
  CompanySettings,
  CoverageZone,
  DashboardKPIs,
  SmsLogEntry,
} from "@/lib/types";
import { formatDateTime } from "@/lib/constants";
import { authFetch } from "@/lib/auth";

function SettingsContent() {
  const { user, refreshUser } = useAdminUser();
  const isAdmin = user?.role === "Admin";
  const isSuperAdmin = Boolean(user?.isSuperAdmin);

  const [kpis, setKpis] = useState<DashboardKPIs>();
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [zones, setZones] = useState<CoverageZone[]>([]);
  const [smsLogs, setSmsLogs] = useState<SmsLogEntry[]>([]);
  const [staff, setStaff] = useState<AuthUser[]>([]);
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);

  // My Account form
  const [accName, setAccName] = useState("");
  const [accUsername, setAccUsername] = useState("");
  const [accEmail, setAccEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);

  // Add Moderator / Staff form (Admin only)
  const [newStaff, setNewStaff] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    role: "Moderator" as AuthRole,
  });
  const [resetTarget, setResetTarget] = useState<AuthUser | null>(null);
  const [resetPass, setResetPass] = useState("");

  // SMS & Zone forms
  const [smsMode, setSmsMode] = useState<"bulk-expired" | "bulk-due">("bulk-expired");
  const [smsText, setSmsText] = useState(
    "Dear {name}, your Upright Link line {code} has BDT {due} due. Pay online at Quick Pay to stay connected."
  );
  const [newZone, setNewZone] = useState({ name: "", nameBn: "", landmarks: "", availability: "Live Fiber" });

  const notify = (msg: string, err = false) => {
    setToast({ msg, err });
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    if (user) {
      setAccName(user.name);
      setAccUsername(user.username);
      setAccEmail(user.email);
    }
  }, [user]);

  const load = useCallback(async () => {
    const res = await fetch("/api/state");
    const data = await res.json();
    setKpis(data.kpis);
    setSettings(data.settings);
    setZones(data.zones || []);
    setSmsLogs(data.smsLogs || []);
    if (isSuperAdmin) {
      const uRes = await authFetch("/api/auth/users");
      if (uRes.ok) {
        const uData = await uRes.json();
        setStaff(uData.users || []);
      }
    } else {
      setStaff([]);
    }
  }, [isSuperAdmin]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword && newPassword !== confirmPassword) {
      notify("New password and confirm password do not match.", true);
      return;
    }
    setSavingAccount(true);
    try {
      const res = await authFetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: accName.trim(),
          username: accUsername.trim(),
          email: accEmail.trim(),
          currentPassword,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Could not update account.", true);
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      await refreshUser();
      await load();
      notify("Account ID & password updated successfully.");
    } finally {
      setSavingAccount(false);
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch("/api/auth/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newStaff),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Could not add staff account.", true);
      return;
    }
    setNewStaff({ name: "", username: "", email: "", password: "", role: "Moderator" });
    notify(`Created ${data.user.role} account (@${data.user.username}).`);
    load();
  };

  const handleToggleStaffActive = async (u: AuthUser) => {
    const res = await authFetch(`/api/auth/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !u.active }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Could not update status.", true);
      return;
    }
    notify(`@${u.username} is now ${data.user.active ? "Active" : "Disabled"}.`);
    load();
  };

  const handleToggleStaffRole = async (u: AuthUser) => {
    const nextRole: AuthRole = u.role === "Admin" ? "Moderator" : "Admin";
    const res = await authFetch(`/api/auth/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: nextRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Could not change role.", true);
      return;
    }
    notify(`@${u.username} role changed to ${nextRole}.`);
    load();
  };

  const handleResetStaffPass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || !resetPass) return;
    const res = await authFetch(`/api/auth/users/${resetTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPassword: resetPass }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Password reset failed.", true);
      return;
    }
    notify(`Password updated for @${resetTarget.username}.`);
    setResetTarget(null);
    setResetPass("");
  };

  const handleDeleteStaff = async (u: AuthUser) => {
    const res = await authFetch(`/api/auth/users/${u.id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Could not delete account.", true);
      return;
    }
    notify(`Deleted @${u.username}.`);
    load();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await authFetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings }),
    });
    if (res.ok) {
      notify("Company & portal settings saved.");
      load();
    } else {
      const data = await res.json();
      notify(data.error || "Failed to save settings.", true);
    }
  };

  const handleToggleGateway = async (id: string) => {
    const res = await authFetch("/api/settings", {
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
    const res = await authFetch("/api/settings", {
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
    await authFetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ removeZoneId: id }),
    });
    notify("Zone removed.");
    load();
  };

  const handleSendSms = async () => {
    const res = await authFetch("/api/sms", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: smsMode, message: smsText, smsType: "Expiry Reminder" }),
    });
    const data = await res.json();
    if (res.ok) {
      notify(`Sent ${data.sentCount} SMS reminders. Balance: ৳${data.smsBalance}`);
      load();
    } else {
      notify(data.error || "Could not send SMS.", true);
    }
  };

  return (
    <div className="space-y-6">
      {toast ? (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-xl px-4 py-3 text-xs font-bold shadow-xl text-white ${
            toast.err ? "bg-rose-600" : "bg-[#1e242b]"
          }`}
        >
          {toast.msg}
        </div>
      ) : null}

      <div>
        <h1 className="text-2xl font-extrabold">
          {isSuperAdmin
            ? "Settings, Super Admin & Team"
            : isAdmin
            ? "Settings & My Account"
            : "My Account & Security"}
        </h1>
        <p className="text-xs opacity-60">
          {isSuperAdmin
            ? "Update your Super Admin ID & password, manage all Admin & Moderator accounts, and configure Upright Link settings."
            : isAdmin
            ? "Update your own ID & password and configure Upright Link system settings."
            : "Update your display name, login ID, and password. System settings are Admin-only."}
        </p>
      </div>

      {/* My Account & Login Credentials (Admin & Moderator) */}
      <form
        onSubmit={handleSaveAccount}
        autoComplete="off"
        className="rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] p-6 space-y-4 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <UserCog className="h-5 w-5 text-[#f5820d]" />
            My Account &amp; Password ({user?.isSuperAdmin ? "Super Admin" : user?.role})
          </h2>
          <span className="rounded-full bg-orange-100 px-3 py-1 text-[11px] font-bold text-[#d96b00]">
            ID: @{user?.username}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="font-bold opacity-70 block mb-1">Display Name</label>
            <input
              required
              value={accName}
              onChange={(e) => setAccName(e.target.value)}
              className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2 outline-none focus:border-[#f5820d]"
            />
          </div>
          <div>
            <label className="font-bold opacity-70 block mb-1">Login ID (Username)</label>
            <input
              required
              value={accUsername}
              onChange={(e) => setAccUsername(e.target.value)}
              placeholder="min 3 chars, no spaces"
              className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2 outline-none focus:border-[#f5820d]"
            />
          </div>
          <div>
            <label className="font-bold opacity-70 block mb-1">Email Address (Optional)</label>
            <input
              type="email"
              value={accEmail}
              onChange={(e) => setAccEmail(e.target.value)}
              placeholder="Optional"
              className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2 outline-none focus:border-[#f5820d]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-200/60">
          <div>
            <label className="font-bold opacity-70 block mb-1">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Required to change ID/email/password"
              autoComplete="current-password"
              className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2 outline-none focus:border-[#f5820d]"
            />
          </div>
          <div>
            <label className="font-bold opacity-70 block mb-1">New Password (Optional)</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Leave blank to keep current"
              autoComplete="new-password"
              className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2 outline-none focus:border-[#f5820d]"
            />
          </div>
          <div>
            <label className="font-bold opacity-70 block mb-1">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat new password"
              autoComplete="new-password"
              className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2 outline-none focus:border-[#f5820d]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingAccount}
          className="inline-flex items-center gap-2 rounded-xl bg-[#f5820d] px-5 py-2.5 font-bold text-white hover:bg-[#d96b00] disabled:opacity-60 transition cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {savingAccount ? "Saving..." : "Update Account & Password"}
        </button>
      </form>

      {/* Moderator & Admin Team Management (Super Admin ONLY) */}
      {isSuperAdmin ? (
        <div className="rounded-3xl border border-slate-200/80 bg-[var(--ul-surface)] p-6 space-y-5 text-xs">
          <div>
            <h2 className="text-base font-extrabold flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-600" /> Moderator &amp; Admin Team
            </h2>
            <p className="opacity-60 mt-0.5">
              Moderators can manage customers, collect/verify bills, and handle support tickets — without changing system settings, packages, or staff accounts.
            </p>
          </div>

          <form onSubmit={handleCreateStaff} autoComplete="off" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <input
              required
              placeholder="Full Name"
              value={newStaff.name}
              onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
              className="rounded-xl border border-slate-200/80 bg-transparent px-3 py-2 outline-none focus:border-[#f5820d]"
            />
            <input
              required
              placeholder="Login ID (e.g. mod1)"
              value={newStaff.username}
              onChange={(e) => setNewStaff({ ...newStaff, username: e.target.value })}
              className="rounded-xl border border-slate-200/80 bg-transparent px-3 py-2 outline-none focus:border-[#f5820d]"
            />
            <input
              type="email"
              placeholder="Email (optional)"
              value={newStaff.email}
              onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
              className="rounded-xl border border-slate-200/80 bg-transparent px-3 py-2 outline-none focus:border-[#f5820d]"
            />
            <input
              required
              type="password"
              placeholder="Password (6+ chars)"
              value={newStaff.password}
              onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
              autoComplete="new-password"
              className="rounded-xl border border-slate-200/80 bg-transparent px-3 py-2 outline-none focus:border-[#f5820d]"
            />
            <select
              value={newStaff.role}
              onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value as AuthRole })}
              className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-3 py-2 outline-none focus:border-[#f5820d]"
            >
              <option value="Moderator">Moderator</option>
              <option value="Admin">Admin</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1e242b] px-4 py-2 font-bold text-white hover:bg-[#f5820d] transition cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" /> Add Staff
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {staff.map((u) => {
              const isSelf = u.id === user?.id;
              const isSuper = Boolean(u.isSuperAdmin);
              return (
                <div
                  key={u.id}
                  className={`rounded-2xl border p-4 flex flex-col gap-3 ${
                    isSuper ? "border-orange-300 bg-orange-50/40" : "border-slate-200/70"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong className="text-sm truncate">{u.name}</strong>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            u.role === "Admin"
                              ? "bg-orange-100 text-[#d96b00]"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {u.role === "Admin" ? <ShieldCheck className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
                          {isSuper ? "Super Admin" : u.role}
                        </span>
                        {isSuper ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#1e242b] px-2 py-0.5 text-[10px] font-bold text-white">
                            Hidden from others
                          </span>
                        ) : null}
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            u.active
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {u.active ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                          {u.active ? "Active" : "Disabled"}
                        </span>
                      </div>
                      <p className="opacity-65 mt-1">
                        ID: <strong>@{u.username}</strong>{u.email ? ` · ${u.email}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setResetTarget(u);
                        setResetPass("");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold hover:border-[#f5820d] cursor-pointer"
                    >
                      <KeyRound className="h-3 w-3" /> Reset Password
                    </button>
                    {!isSelf && !isSuper ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleStaffRole(u)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold hover:border-blue-500 cursor-pointer"
                        >
                          Make {u.role === "Admin" ? "Moderator" : "Admin"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStaffActive(u)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-semibold hover:border-amber-500 cursor-pointer"
                        >
                          {u.active ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStaff(u)}
                          className="ml-auto inline-flex items-center gap-1 rounded-lg bg-rose-50 text-rose-600 px-2.5 py-1.5 font-semibold hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" /> Remove
                        </button>
                      </>
                    ) : (
                      <span className="ml-auto text-[10px] font-bold opacity-55">
                        {isSuper ? "Protected Owner" : "You"}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {resetTarget ? (
            <form
              onSubmit={handleResetStaffPass}
              className="rounded-2xl border border-orange-200 bg-orange-50/60 p-4 flex flex-wrap items-center gap-3"
            >
              <span className="font-bold text-[#d96b00]">
                New password for @{resetTarget.username}:
              </span>
              <input
                required
                type="password"
                value={resetPass}
                onChange={(e) => setResetPass(e.target.value)}
                placeholder="Enter new password (6+ chars)"
                className="flex-1 min-w-[180px] rounded-xl border border-orange-200 bg-white px-3 py-2 text-[#1e242b] outline-none"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#f5820d] px-4 py-2 font-bold text-white cursor-pointer"
              >
                Save Password
              </button>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
            </form>
          ) : null}
        </div>
      ) : (
        <div className="rounded-3xl border border-blue-200/80 bg-blue-50/60 p-5 text-xs text-blue-800 flex items-center gap-3">
          <Shield className="h-5 w-5 shrink-0" />
          <p>
            {isAdmin
              ? "You can update your own ID and password above. Managing or resetting other staff accounts is restricted."
              : "You are signed in as a Moderator. Company branding, payment gateways, SMS center, POP zones, and staff management are restricted."}
          </p>
        </div>
      )}

      {/* Admin-Only System Settings */}
      {isAdmin ? (
        <>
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
        </>
      ) : null}
    </div>
  );
}

export default function AdminSettingsPage() {
  return (
    <AdminShell>
      <SettingsContent />
    </AdminShell>
  );
}
