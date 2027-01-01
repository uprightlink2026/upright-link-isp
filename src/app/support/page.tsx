"use client";

import React, { useState } from "react";
import {
  Headphones,
  Phone,
  Mail,
  MessageCircle,
  Search,
  CheckCircle2,
  ChevronDown,
  Send,
  Ticket,
} from "lucide-react";
import { PublicNavbar } from "@/components/PublicNavbar";
import { PublicFooter } from "@/components/PublicFooter";
import { ISSUE_CODES, formatDateTime } from "@/lib/constants";
import type { SupportTicket, TicketCategory } from "@/lib/types";
import { useLang } from "@/lib/i18n";

const TROUBLESHOOTING = [
  {
    title: "ONU showing blinking Red LOS light",
    steps: "Check that the yellow optical patch cord is not tightly bent or unplugged. Power-cycle the ONU for 30 seconds. If LOS keeps blinking, open a Problem token immediately.",
  },
  {
    title: "Slow Wi-Fi or evening buffering",
    steps: "Connect closer to the router or switch to the 5GHz band. Restart the Wi-Fi router and test a direct LAN cable speed if possible before submitting an Internet Speed token.",
  },
  {
    title: "Error 691 (Authentication Failed)",
    steps: "This usually occurs when a monthly invoice is expired or the line was reset. Check your status in Quick Pay, or open a ticket if you have already paid.",
  },
  {
    title: "Want to upgrade package or shift house?",
    steps: "Select the 'Info' category below and pick 'Package Upgrade' or 'House Shift'. Our team schedules same-day updates.",
  },
];

export default function SupportPage() {
  const { t } = useLang();
  const [category, setCategory] = useState<TicketCategory>("Problem");
  const [issueCode, setIssueCode] = useState<string>(ISSUE_CODES.Problem[0]);
  const [customerCode, setCustomerCode] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState<SupportTicket | null>(null);
  const [error, setError] = useState("");

  const [trackQuery, setTrackQuery] = useState("");
  const [tracked, setTracked] = useState<SupportTicket[]>([]);
  const [trackSearched, setTrackSearched] = useState(false);
  const [openGuide, setOpenGuide] = useState(0);

  const handleCategoryChange = (next: TicketCategory) => {
    setCategory(next);
    setIssueCode(ISSUE_CODES[next][0]);
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerCode: customerCode.trim() || "GUEST",
          customerName: customerName.trim() || "Subscriber",
          phone: phone.trim(),
          category,
          issueCode,
          priority: issueCode.includes("LOS") || issueCode.includes("Down") ? "Urgent" : "Normal",
          subject: subject.trim() || issueCode,
          description: description.trim() || issueCode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create ticket");
      } else {
        setCreatedTicket(data.ticket);
        setTrackQuery(data.ticket.ticketCode);
        setTracked([data.ticket]);
        setTrackSearched(true);
        setSubject("");
        setDescription("");
      }
    } catch {
      setError("Network error while creating ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackQuery.trim()) return;
    setTrackSearched(true);
    const res = await fetch(`/api/tickets?q=${encodeURIComponent(trackQuery.trim())}`);
    const data = await res.json();
    setTracked(data.tickets || []);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8fc]">
      <PublicNavbar />

      <main className="flex-1 mx-auto max-w-7xl w-full px-4 py-12 sm:px-6 space-y-10">
        {/* Header */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white border border-orange-200 p-5 flex items-center gap-3.5 shadow-sm">
            <div className="h-11 w-11 rounded-xl bg-[#f5820d] text-white flex items-center justify-center shrink-0">
              <Phone className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500">24/7 Helpline</p>
              <p className="text-base font-extrabold text-[#1e242b]">01353-046060</p>
            </div>
          </div>
          <a
            href="https://wa.me/8801353046060"
            target="_blank"
            rel="noreferrer"
            className="rounded-2xl bg-emerald-600 text-white p-5 flex items-center gap-3.5 hover:bg-emerald-700 transition"
          >
            <div className="h-11 w-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-emerald-100">WhatsApp Desk</p>
              <p className="text-base font-extrabold">Chat Live Now</p>
            </div>
          </a>
          <div className="rounded-2xl bg-white border border-slate-200 p-5 flex items-center gap-3.5">
            <div className="h-11 w-11 rounded-xl bg-orange-50 text-[#f5820d] flex items-center justify-center shrink-0">
              <Mail className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Support Email</p>
              <p className="text-sm font-extrabold text-[#1e242b] truncate">Uprightlink400@gmail.com</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Support Token Form */}
          <div className="lg:col-span-7 rounded-3xl bg-white border border-slate-200 p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5">
              <Headphones className="h-6 w-6 text-[#f5820d]" />
              <div>
                <h1 className="text-2xl font-extrabold text-[#1e242b]">
                  {t("Open a Support Token", "সাপোর্ট টিকেট খুলুন")}
                </h1>
                <p className="text-xs text-slate-500">
                  Categorized tokens route straight to our NOC &amp; Fiber field team.
                </p>
              </div>
            </div>

            {createdTicket ? (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-sm text-emerald-900">
                  <p className="font-bold">Ticket Created: <span className="font-mono">{createdTicket.ticketCode}</span></p>
                  <p className="text-xs mt-0.5">Category: {createdTicket.category} → {createdTicket.issueCode}</p>
                </div>
              </div>
            ) : null}

            <form onSubmit={handleCreateTicket} className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {(["Problem", "Connection", "Info"] as TicketCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`rounded-xl border py-2.5 text-xs font-bold transition cursor-pointer ${
                      category === cat
                        ? "border-[#f5820d] bg-orange-50 text-[#d96b00]"
                        : "border-slate-200 text-slate-600"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Issue Code</label>
                  <select
                    value={issueCode}
                    onChange={(e) => setIssueCode(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#f5820d]"
                  >
                    {ISSUE_CODES[category].map((ic) => (
                      <option key={ic} value={ic}>{ic}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Customer Code (UP###)</label>
                  <input
                    type="text"
                    value={customerCode}
                    onChange={(e) => setCustomerCode(e.target.value)}
                    placeholder="e.g. UP101"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#f5820d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Your Name</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#f5820d]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Contact Phone *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XX-XXXXXX"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#f5820d]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Subject *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Short summary of the issue"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#f5820d]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Details</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what lights show on your ONU/router or when the issue started..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#f5820d]"
                />
              </div>

              {error ? <p className="text-xs font-semibold text-rose-600">{error}</p> : null}

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#f5820d] py-3 text-sm font-bold text-white hover:bg-[#d96b00] transition cursor-pointer"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Submitting..." : "Submit Support Token"}
              </button>
            </form>
          </div>

          {/* Right column: Tracker + Quick Self-Help */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="text-lg font-extrabold text-[#1e242b] flex items-center gap-2">
                <Ticket className="h-5 w-5 text-[#f5820d]" />
                Track Ticket Status
              </h2>
              <form onSubmit={handleTrack} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={trackQuery}
                    onChange={(e) => setTrackQuery(e.target.value)}
                    placeholder="TKT-2027-0105 or UP104"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm outline-none focus:border-[#f5820d]"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-[#1e242b] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Track
                </button>
              </form>

              {trackSearched ? (
                tracked.length === 0 ? (
                  <p className="text-xs text-slate-500">No matching tickets found.</p>
                ) : (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {tracked.map((tk) => (
                      <div key={tk.id} className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-extrabold text-[#d96b00]">{tk.ticketCode}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              tk.status === "Closed"
                                ? "bg-emerald-100 text-emerald-700"
                                : tk.status === "Open"
                                ? "bg-rose-100 text-rose-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {tk.status}
                          </span>
                        </div>
                        <p className="font-bold text-slate-800">{tk.subject}</p>
                        <p className="text-slate-500">{tk.category} · {tk.issueCode} · {tk.assignedTo}</p>
                        {tk.resolutionNote ? (
                          <p className="text-emerald-700 bg-emerald-50 rounded-lg px-2 py-1 mt-1">
                            Note: {tk.resolutionNote}
                          </p>
                        ) : null}
                        <p className="text-[10px] text-slate-400">{formatDateTime(tk.updatedAt)}</p>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <p className="text-xs text-slate-500">Try tracking <button type="button" onClick={() => setTrackQuery("TKT-2027-0105")} className="font-bold text-[#d96b00] underline cursor-pointer">TKT-2027-0105</button> or <button type="button" onClick={() => setTrackQuery("UP101")} className="font-bold text-[#d96b00] underline cursor-pointer">UP101</button>.</p>
              )}
            </div>

            <div className="rounded-3xl bg-white border border-slate-200 p-6 shadow-sm space-y-3">
              <h2 className="text-lg font-extrabold text-[#1e242b]">Quick Troubleshooting</h2>
              {TROUBLESHOOTING.map((g, i) => (
                <div key={g.title} className="border-b border-slate-100 last:border-0 pb-2.5 last:pb-0">
                  <button
                    type="button"
                    onClick={() => setOpenGuide(openGuide === i ? -1 : i)}
                    className="flex w-full items-center justify-between text-left text-xs font-bold text-slate-800 py-1 cursor-pointer"
                  >
                    <span>{g.title}</span>
                    <ChevronDown className={`h-4 w-4 text-[#f5820d] transition ${openGuide === i ? "rotate-180" : ""}`} />
                  </button>
                  {openGuide === i ? (
                    <p className="text-xs text-slate-600 leading-relaxed pt-1">{g.steps}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
