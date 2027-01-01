"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Package,
  Wallet,
  Headphones,
  Settings,
  Search,
  UserPlus,
  Bell,
  Moon,
  Sun,
  Menu,
  X,
  ExternalLink,
  LogOut,
  ShieldCheck,
  Shield,
  Wifi,
  WifiOff,
  Lock,
  Eye,
  EyeOff,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";
import type { AuthUser, DashboardKPIs } from "@/lib/types";
import { useTheme } from "@/lib/theme";
import { authFetch, clearAuthToken, getAuthToken, setAuthToken } from "@/lib/auth";

interface AdminAuthContextValue {
  user: AuthUser | null;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
}

const AdminAuthContext = createContext<AdminAuthContextValue>({
  user: null,
  refreshUser: async () => {},
  logout: async () => {},
});

export function useAdminUser() {
  return useContext(AdminAuthContext);
}

const ADMIN_NAV = [
  { href: "/admin", label: "Dashboard", modLabel: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/customers", label: "Customers", modLabel: "Customers", icon: Users },
  { href: "/admin/packages", label: "Packages", modLabel: "Packages", icon: Package },
  { href: "/admin/billing", label: "Billing & Payments", modLabel: "Billing & Payments", icon: Wallet },
  { href: "/admin/support", label: "Support & Tokens", modLabel: "Support & Tokens", icon: Headphones },
  { href: "/admin/settings", label: "Settings & Staff", modLabel: "My Account", icon: Settings },
];

export function AdminShell({
  children,
  kpis,
}: {
  children: React.ReactNode;
  kpis?: DashboardKPIs;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const dark = theme === "dark";
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuQuery, setMenuQuery] = useState("");
  const [quickSearch, setQuickSearch] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);

  const [checking, setChecking] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState("");

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setChecking(false);
      return;
    }
    try {
      const res = await authFetch("/api/auth/me");
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
      } else {
        clearAuthToken();
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setChecking(false);
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.removeItem("ul_admin_auth");
      window.sessionStorage.removeItem("ul_admin_session");
    } catch {
      // ignore
    }
    refreshUser();
  }, [refreshUser]);

  const toggleDark = () => toggleTheme();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const idTrim = identifier.trim();
    if (!idTrim || !password) {
      setLoginError("Please enter your ID / email and password.");
      return;
    }
    setSubmitting(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: idTrim, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.token || !data.user) {
        setLoginError(data.error || "Invalid ID or password.");
        return;
      }
      setAuthToken(data.token);
      setUser(data.user);
      setPassword("");
      setIdentifier("");
    } catch {
      setLoginError("Unable to reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await authFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    clearAuthToken();
    setUser(null);
    setPassword("");
    setIdentifier("");
    setShowPassword(false);
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickSearch.trim()) {
      router.push(`/admin/customers?q=${encodeURIComponent(quickSearch.trim())}`);
    }
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f8fc]">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-orange-200 border-t-[#f5820d]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#f6f8fc] flex items-center justify-center p-4">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-200">
          {/* Left visual panel (Light Mode default) */}
          <div className="ul-card-accent hidden md:flex flex-col justify-between bg-gradient-to-br from-orange-50 via-white to-slate-50 border-r border-slate-200 p-8 text-[#1e242b] relative overflow-hidden">
            <div className="pointer-events-none absolute -top-16 -right-16 h-60 w-60 rounded-full bg-[#f5820d]/15 blur-3xl" />
            <div className="relative">
              <BrandLogo variant="light" subtitle="ISP Billing & NOC Suite" />
            </div>
            <div className="relative space-y-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-100 px-3 py-1 text-xs font-bold text-[#d96b00]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Upright Link Operations Console
              </span>
              <h1 className="text-3xl font-extrabold leading-tight text-[#1e242b]">
                Smart Billing.<br />Always Connected.
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Manage subscribers, packages, online payments, new connection leads, support tokens, and staff roles from one secure workspace.
              </p>
            </div>
            <div className="relative flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-slate-700 font-semibold">
                <Lock className="h-3.5 w-3.5 text-[#f5820d]" /> Protected Staff Access
              </span>
              <span>Admin &amp; Moderator Login</span>
            </div>
          </div>

          {/* Right login form — strictly blank, zero exposed credentials */}
          <div className="p-8 sm:p-10 flex flex-col justify-center">
            <div className="md:hidden mb-6">
              <BrandLogo subtitle="Staff Login" />
            </div>
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-[#d96b00] mb-3">
              <Lock className="h-3.5 w-3.5" /> Staff Login
            </span>
            <h2 className="text-2xl font-extrabold text-[#1e242b]">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500">
              Enter your Admin or Moderator ID and password to continue.
            </p>

            <form onSubmit={handleLogin} autoComplete="off" className="mt-6 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Admin / Moderator ID or Email
                </label>
                <input
                  type="text"
                  name="identifier"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your ID or email"
                  autoComplete="username"
                  required
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-[#1e242b] outline-none focus:border-[#f5820d] focus:bg-white transition"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 pr-11 text-sm text-[#1e242b] outline-none focus:border-[#f5820d] focus:bg-white transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {loginError ? (
                <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600">
                  {loginError}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-[#f5820d] py-3 text-sm font-bold text-white shadow-md shadow-orange-500/25 hover:bg-[#d96b00] disabled:opacity-60 transition cursor-pointer"
              >
                {submitting ? "Signing in..." : "Sign in to Dashboard"}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between text-xs text-slate-500">
              <Link href="/" className="font-semibold text-[#d96b00] hover:underline">
                ← Back to Public Website
              </Link>
              <span>Authorized staff only</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = user.role === "Admin";
  const filteredNav = ADMIN_NAV.filter((n) => {
    const label = isAdmin ? n.label : n.modLabel;
    return label.toLowerCase().includes(menuQuery.trim().toLowerCase());
  });
  const notifCount =
    (kpis?.pendingRequests ?? 0) +
    (kpis?.openTickets ?? 0) +
    (kpis?.pendingPayments ?? 0);

  return (
    <AdminAuthContext.Provider value={{ user, refreshUser, logout: handleLogout }}>
      <div
        className={`min-h-screen w-full overflow-x-clip flex ${
          dark ? "admin-dark bg-[#0f141b] text-slate-100" : "bg-[#f6f8fc] text-[#18202c]"
        }`}
      >
        {/* Mobile overlay */}
        {sidebarOpen ? (
          <div
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        ) : null}

        {/* Sidebar */}
        <aside
          className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 border-r transition-transform duration-200 flex flex-col ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
          } ${
            dark
              ? "bg-[#141b24] border-slate-800"
              : "bg-white border-slate-200"
          }`}
        >
          <div className="flex h-16 items-center justify-between px-4 border-b border-inherit">
            <Link href="/admin">
              <BrandLogo
                variant={dark ? "dark" : "light"}
                subtitle={user.isSuperAdmin ? "Super Admin" : isAdmin ? "Admin Panel" : "Moderator Panel"}
              />
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden rounded-lg p-1.5 opacity-70 hover:opacity-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="p-3">
            <div
              className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs ${
                dark ? "border-slate-700 bg-slate-900/60" : "border-slate-200 bg-slate-50"
              }`}
            >
              <Search className="h-3.5 w-3.5 opacity-50" />
              <input
                type="text"
                value={menuQuery}
                onChange={(e) => setMenuQuery(e.target.value)}
                placeholder="Search menu..."
                className="w-full bg-transparent outline-none"
              />
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-3 space-y-1">
            {filteredNav.map((item) => {
              const Icon = item.icon;
              const label = isAdmin ? item.label : item.modLabel;
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-[#f5820d] text-white shadow-sm shadow-orange-500/30"
                      : dark
                      ? "text-slate-300 hover:bg-slate-800"
                      : "text-slate-600 hover:bg-slate-100 hover:text-[#1e242b]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                  {item.href === "/admin/customers" && (kpis?.pendingRequests ?? 0) > 0 ? (
                    <span
                      className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active ? "bg-white text-[#d96b00]" : "bg-orange-100 text-[#d96b00]"
                      }`}
                    >
                      {kpis?.pendingRequests}
                    </span>
                  ) : null}
                  {item.href === "/admin/billing" && (kpis?.pendingPayments ?? 0) > 0 ? (
                    <span
                      className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active ? "bg-white text-[#d96b00]" : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {kpis?.pendingPayments}
                    </span>
                  ) : null}
                  {item.href === "/admin/support" && (kpis?.openTickets ?? 0) > 0 ? (
                    <span
                      className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        active ? "bg-white text-[#d96b00]" : "bg-rose-100 text-rose-700"
                      }`}
                    >
                      {kpis?.openTickets}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>

          <div className="p-3 border-t border-inherit space-y-2">
            <div
              className={`rounded-xl border px-3 py-2 text-xs ${
                dark ? "border-slate-800 bg-slate-900/50" : "border-slate-200 bg-slate-50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold truncate">{user.name}</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                    isAdmin
                      ? "bg-orange-100 text-[#d96b00]"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {isAdmin ? <ShieldCheck className="h-3 w-3" /> : <Shield className="h-3 w-3" />}
                  {user.isSuperAdmin ? "Super Admin" : user.role}
                </span>
              </div>
              <p className="text-[11px] opacity-60 truncate mt-0.5">@{user.username}</p>
            </div>
            <Link
              href="/"
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                dark
                  ? "border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-800"
                  : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
              }`}
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#f5820d]" />
              View Public Website
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 min-w-0 w-full flex flex-col overflow-x-clip">
          {/* Top bar */}
          <header
            className={`sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b px-4 sm:px-6 backdrop-blur-md ${
              dark
                ? "bg-[#141b24]/90 border-slate-800"
                : "bg-white/90 border-slate-200"
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden rounded-lg border border-slate-200/60 p-2"
                aria-label="Open sidebar"
              >
                <Menu className="h-4 w-4" />
              </button>
              <form
                onSubmit={handleQuickSearch}
                className={`hidden sm:flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm w-60 md:w-72 ${
                  dark ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-slate-50"
                }`}
              >
                <Search className="h-4 w-4 opacity-50 shrink-0" />
                <input
                  type="text"
                  value={quickSearch}
                  onChange={(e) => setQuickSearch(e.target.value)}
                  placeholder="Search customer, UP code..."
                  className="w-full bg-transparent outline-none text-xs"
                />
              </form>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/admin/settings"
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${
                  isAdmin
                    ? "bg-orange-100 text-[#d96b00]"
                    : "bg-blue-100 text-blue-700"
                }`}
                title="Account Settings"
              >
                {isAdmin ? <ShieldCheck className="h-3.5 w-3.5" /> : <Shield className="h-3.5 w-3.5" />}
                <span>{user.isSuperAdmin ? "Super Admin" : user.role}</span>
              </Link>

              <Link
                href="/admin/customers?add=1"
                className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-3.5 py-1.5 text-xs font-bold text-[#d96b00] hover:bg-orange-100 transition"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Add Customer
              </Link>

              <Link
                href="/admin/customers?status=Online"
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-600"
              >
                <Wifi className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Online</span>
                <span>{kpis?.onlineClients ?? "—"}</span>
              </Link>

              <Link
                href="/admin/customers?status=Offline"
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-3 py-1.5 text-xs font-bold text-rose-600"
              >
                <WifiOff className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Offline</span>
                <span>{kpis?.offlineClients ?? "—"}</span>
              </Link>

              {/* Notifications */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((s) => !s)}
                  className={`relative rounded-full border p-2 cursor-pointer ${
                    dark ? "border-slate-700 bg-slate-900" : "border-slate-200 bg-white"
                  }`}
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {notifCount > 0 ? (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {notifCount}
                    </span>
                  ) : null}
                </button>
                {notifOpen ? (
                  <div
                    className={`absolute right-0 mt-2 w-72 rounded-2xl border p-4 shadow-xl z-50 ${
                      dark ? "bg-[#171f2a] border-slate-700" : "bg-white border-slate-200"
                    }`}
                  >
                    <p className="text-xs font-extrabold uppercase tracking-wider opacity-60 mb-3">
                      Action Center
                    </p>
                    <div className="space-y-2 text-xs">
                      <Link
                        href="/admin/billing"
                        onClick={() => setNotifOpen(false)}
                        className="flex items-center justify-between rounded-xl bg-amber-500/15 p-3 font-semibold text-amber-700 hover:bg-amber-500/25"
                      >
                        <span>Pending Payment Verifications</span>
                        <span className="font-extrabold">{kpis?.pendingPayments ?? 0}</span>
                      </Link>
                      <Link
                        href="/admin/customers?tab=requests"
                        onClick={() => setNotifOpen(false)}
                        className="flex items-center justify-between rounded-xl bg-orange-500/10 p-3 font-semibold text-[#f5820d] hover:bg-orange-500/20"
                      >
                        <span>Pending Connection Requests</span>
                        <span className="font-extrabold">{kpis?.pendingRequests ?? 0}</span>
                      </Link>
                      <Link
                        href="/admin/support"
                        onClick={() => setNotifOpen(false)}
                        className="flex items-center justify-between rounded-xl bg-rose-500/10 p-3 font-semibold text-rose-500 hover:bg-rose-500/20"
                      >
                        <span>Open Support Tokens</span>
                        <span className="font-extrabold">{kpis?.openTickets ?? 0}</span>
                      </Link>
                    </div>
                  </div>
                ) : null}
              </div>

              <button
                type="button"
                onClick={toggleDark}
                className={`rounded-full border p-2 cursor-pointer ${
                  dark ? "border-slate-700 bg-slate-900 text-amber-300" : "border-slate-200 bg-white text-slate-600"
                }`}
                aria-label="Toggle dark mode"
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </AdminAuthContext.Provider>
  );
}
