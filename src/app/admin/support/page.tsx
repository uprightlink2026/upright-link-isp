"use client";

import React, { useEffect, useState } from "react";
import { Headphones, Plus, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import type { DashboardKPIs, SupportTicket, TicketCategory, TicketStatus } from "@/lib/types";
import { ISSUE_CODES, TECHNICIANS, formatDateTime } from "@/lib/constants";
import { authFetch } from "@/lib/auth";

export default function AdminSupportPage() {
  const [kpis, setKpis] = useState<DashboardKPIs>();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [statusFilter, setStatusFilter] = useState("All");
  const [catFilter, setCatFilter] = useState("All");
  const [createOpen, setCreateOpen] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [newTicket, setNewTicket] = useState({
    customerCode: "UP101",
    category: "Problem" as TicketCategory,
    issueCode: ISSUE_CODES.Problem[0],
    priority: "Normal",
    subject: "",
    description: "",
  });

  const load = async () => {
    const res = await fetch("/api/state");
    const data = await res.json();
    setKpis(data.kpis);
    setTickets(data.tickets || []);
  };

  useEffect(() => {
    load();
  }, []);

  const updateTicket = async (id: string, patch: Partial<SupportTicket>) => {
    const res = await authFetch(`/api/tickets/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    if (res.ok) load();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch("/api/tickets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newTicket),
    });
    if (res.ok) {
      setCreateOpen(false);
      setNewTicket({ ...newTicket, subject: "", description: "" });
      load();
    }
  };

  const filtered = tickets.filter((t) => {
    if (statusFilter !== "All" && t.status !== statusFilter) return false;
    if (catFilter !== "All" && t.category !== catFilter) return false;
    return true;
  });

  return (
    <AdminShell kpis={kpis}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold flex items-center gap-2">
              <Headphones className="h-6 w-6 text-[#f5820d]" /> Support Token Desk
            </h1>
            <p className="text-xs opacity-60">Assign technicians, track Problem/Connection/Info categories, and resolve tickets.</p>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#f5820d] px-4 py-2.5 text-xs font-bold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Create Token
          </button>
        </div>

        {/* Summary Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          {[
            { label: "Open", val: tickets.filter((t) => t.status === "Open").length, cls: "text-rose-500" },
            { label: "Assigned", val: tickets.filter((t) => t.status === "Assigned").length, cls: "text-amber-500" },
            { label: "In Progress", val: tickets.filter((t) => t.status === "In Progress").length, cls: "text-sky-500" },
            { label: "Closed", val: tickets.filter((t) => t.status === "Closed").length, cls: "text-emerald-600" },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-slate-200/80 bg-[var(--ul-surface)] p-4">
              <p className="text-xs font-bold opacity-60">{s.label}</p>
              <p className={`text-2xl font-extrabold mt-1 ${s.cls}`}>{s.val}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2">
          {["All", "Open", "Assigned", "In Progress", "Closed"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3.5 py-1 text-xs font-bold cursor-pointer ${
                statusFilter === s ? "bg-[#1e242b] text-white" : "bg-[var(--ul-surface)] border border-slate-200/70"
              }`}
            >
              {s}
            </button>
          ))}
          <span className="mx-1 opacity-30">|</span>
          {["All", "Problem", "Connection", "Info"].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`rounded-full px-3.5 py-1 text-xs font-bold cursor-pointer ${
                catFilter === c ? "bg-[#f5820d] text-white" : "bg-[var(--ul-surface)] border border-slate-200/70"
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Ticket List */}
        <div className="space-y-3">
          {filtered.map((tk) => (
            <div key={tk.id} className="rounded-2xl border border-slate-200/80 bg-[var(--ul-surface)] p-5 space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-extrabold text-[#f5820d]">{tk.ticketCode}</span>
                    <span className="rounded-md bg-slate-500/10 px-2 py-0.5 font-bold">{tk.category}</span>
                    <span className="font-semibold opacity-75">{tk.issueCode}</span>
                    <span className="rounded-full bg-rose-500/10 text-rose-500 px-2 py-0.5 text-[10px] font-bold">
                      {tk.priority}
                    </span>
                  </div>
                  <h2 className="mt-1.5 text-sm font-extrabold">{tk.subject}</h2>
                  <p className="opacity-70 mt-0.5">{tk.description}</p>
                  <p className="opacity-50 mt-1">
                    {tk.customerCode} · {tk.customerName} ({tk.phone}) · Updated {formatDateTime(tk.updatedAt)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <select
                    value={tk.assignedTo}
                    onChange={(e) => updateTicket(tk.id, { assignedTo: e.target.value, status: tk.status === "Open" ? "Assigned" : tk.status })}
                    className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-2.5 py-1.5 font-semibold"
                  >
                    <option value="Unassigned">Unassigned</option>
                    {TECHNICIANS.map((tech) => (
                      <option key={tech} value={tech}>{tech}</option>
                    ))}
                  </select>
                  <select
                    value={tk.status}
                    onChange={(e) => updateTicket(tk.id, { status: e.target.value as TicketStatus })}
                    className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-2.5 py-1.5 font-bold"
                  >
                    <option value="Open">Open</option>
                    <option value="Assigned">Assigned</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200/50">
                <input
                  type="text"
                  placeholder={tk.resolutionNote || "Add resolution / technician note..."}
                  value={noteDrafts[tk.id] ?? ""}
                  onChange={(e) => setNoteDrafts((d) => ({ ...d, [tk.id]: e.target.value }))}
                  className="flex-1 min-w-[200px] rounded-xl border border-slate-200/80 bg-transparent px-3 py-1.5 outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if ((noteDrafts[tk.id] ?? "").trim()) {
                      updateTicket(tk.id, { resolutionNote: noteDrafts[tk.id].trim() });
                      setNoteDrafts((d) => ({ ...d, [tk.id]: "" }));
                    }
                  }}
                  className="rounded-xl bg-[#1e242b] px-3.5 py-1.5 font-bold text-white cursor-pointer"
                >
                  Save Note
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {createOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form onSubmit={handleCreate} className="w-full max-w-md rounded-3xl bg-[var(--ul-surface)] p-6 shadow-2xl space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Create Support Token</h2>
              <button type="button" onClick={() => setCreateOpen(false)} className="cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <input required placeholder="Customer Code (e.g. UP101)" value={newTicket.customerCode} onChange={(e) => setNewTicket({ ...newTicket, customerCode: e.target.value })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5" />
            <div className="grid grid-cols-2 gap-3">
              <select
                value={newTicket.category}
                onChange={(e) => {
                  const cat = e.target.value as TicketCategory;
                  setNewTicket({ ...newTicket, category: cat, issueCode: ISSUE_CODES[cat][0] });
                }}
                className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-3 py-2.5"
              >
                <option value="Problem">Problem</option>
                <option value="Connection">Connection</option>
                <option value="Info">Info</option>
              </select>
              <select value={newTicket.issueCode} onChange={(e) => setNewTicket({ ...newTicket, issueCode: e.target.value })} className="rounded-xl border border-slate-200/80 bg-[var(--ul-surface)] px-3 py-2.5">
                {ISSUE_CODES[newTicket.category].map((ic) => <option key={ic} value={ic}>{ic}</option>)}
              </select>
            </div>
            <input required placeholder="Subject" value={newTicket.subject} onChange={(e) => setNewTicket({ ...newTicket, subject: e.target.value })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5" />
            <textarea rows={3} placeholder="Issue details..." value={newTicket.description} onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })} className="w-full rounded-xl border border-slate-200/80 bg-transparent px-3 py-2.5" />
            <button type="submit" className="w-full rounded-xl bg-[#f5820d] py-3 text-sm font-bold text-white cursor-pointer">
              Create Token
            </button>
          </form>
        </div>
      ) : null}
    </AdminShell>
  );
}
