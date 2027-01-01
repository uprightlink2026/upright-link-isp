import type { PaymentMethod, TicketCategory } from "./types";

export const ISSUE_CODES: Record<TicketCategory, string[]> = {
  Problem: [
    "Line Disconnect Problem",
    "Internet Speed",
    "High Latency",
    "Packet Loss",
    "YouTube Buffering",
    "Wifi Router Problem",
    "Optical LOS / Red Light",
    "Getting (Error 691)",
    "Switch Down",
    "GGC Down",
  ],
  Connection: [
    "New Connection Setup",
    "Reopen Connection",
    "Temporary Disable",
    "Line Close Request",
  ],
  Info: [
    "Package Upgrade",
    "Package Downgrade",
    "House Shift",
    "Request For MAC Change",
    "Contact Details Update",
    "Billing Inquiry",
  ],
};

export const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  { short: string; color: string; bg: string; text: string; instruction: string; instructionBn: string }
> = {
  "bKash Send Money": {
    short: "bKash",
    color: "#E2136E",
    bg: "#FDF2F7",
    text: "#B80D57",
    instruction: "Demo bKash Merchant/Personal: 01353-046060 (use your UP code as reference).",
    instructionBn: "ডেমো বিকাশ নম্বর: 01353-046060 (রেফারেন্সে আপনার UP কোড দিন)।",
  },
  "Nagad Send Money": {
    short: "Nagad",
    color: "#F7941D",
    bg: "#FFF6EB",
    text: "#B85E00",
    instruction: "Demo Nagad Personal: 01353-046060 (instant auto-verification in production).",
    instructionBn: "ডেমো নগদ নম্বর: 01353-046060 (লাইভ ভার্সনে সাথে সাথে ভেরিফাই হবে)।",
  },
  Rocket: {
    short: "Rocket",
    color: "#8C3494",
    bg: "#F8F0F9",
    text: "#6F2575",
    instruction: "Demo Rocket Biller ID: 01353-046060-9.",
    instructionBn: "ডেমো রকেট বিলার নম্বর: 01353-046060-9।",
  },
  Upay: {
    short: "Upay",
    color: "#00529B",
    bg: "#EFF6FC",
    text: "#00427C",
    instruction: "Pay easily from Upay app using your Upright Link Customer Code.",
    instructionBn: "আপনার কাস্টমার কোড ব্যবহার করে উপায় অ্যাপ থেকে সহজেই বিল দিন।",
  },
  "TallyPay QR": {
    short: "TallyPay",
    color: "#E11D48",
    bg: "#FFF1F2",
    text: "#BE123C",
    instruction: "Scan Bangla QR / TallyPay static QR and enter your TrxID.",
    instructionBn: "বাংলা কিউআর / ট্যালিপে কিউআর স্ক্যান করে TrxID দিন।",
  },
  SSLCommerz: {
    short: "SSLCommerz",
    color: "#2563EB",
    bg: "#EFF6FF",
    text: "#1D4ED8",
    instruction: "Cards (Visa, Mastercard, Nexus) & Internet Banking via SSLCommerz.",
    instructionBn: "ভিসা, মাস্টারকার্ড, নেক্সাস ও ইন্টারনেট ব্যাংকিং (SSLCommerz)।",
  },
  ShurjoPay: {
    short: "ShurjoPay",
    color: "#0EA5E9",
    bg: "#F0F9FF",
    text: "#0369A1",
    instruction: "Instant digital checkout via ShurjoPay.",
    instructionBn: "সূর্যপে-এর মাধ্যমে দ্রুত অনলাইন পেমেন্ট।",
  },
  UddoktaPay: {
    short: "UddoktaPay",
    color: "#6366F1",
    bg: "#EEF2FF",
    text: "#4338CA",
    instruction: "Automated MFS verification via UddoktaPay.",
    instructionBn: "উদ্যোক্তাপে-এর মাধ্যমে অটোমেটেড বিল ভেরিফিকেশন।",
  },
  Cash: {
    short: "Cash",
    color: "#10B981",
    bg: "#ECFDF5",
    text: "#047857",
    instruction: "Collected in cash at Upright Link office or by field collector.",
    instructionBn: "আপরাইট লিংক অফিস বা কালেক্টরের মাধ্যমে নগদ গ্রহণ।",
  },
};

export const TECHNICIANS = [
  "Rafiq Hasan (Field Lead)",
  "Tanvir Alam (Fiber Team)",
  "Sajjad Hossain (NOC)",
  "Imran Khan (Support Desk)",
];

export const STATUS_COLORS: Record<string, { bg: string; text: string; dot: string }> = {
  Active: { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" },
  Expired: { bg: "bg-purple-50", text: "text-purple-700", dot: "bg-purple-500" },
  Deactive: { bg: "bg-rose-50", text: "text-rose-700", dot: "bg-rose-500" },
  Disabled: { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
  Free: { bg: "bg-sky-50", text: "text-sky-700", dot: "bg-sky-500" },
  Pending: { bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-500" },
  Left: { bg: "bg-slate-100", text: "text-slate-600", dot: "bg-slate-400" },
};

export function formatBdt(amount: number): string {
  return `৳${Math.round(amount).toLocaleString("en-US")}`;
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(dateStr: string): string {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function addDaysIso(dateStr: string, days: number): string {
  const base = new Date(dateStr);
  if (Number.isNaN(base.getTime())) {
    const fallback = new Date("2027-01-01T12:00:00Z");
    fallback.setDate(fallback.getDate() + days);
    return fallback.toISOString().slice(0, 10);
  }
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

export function getDaysRemaining(expiryDate: string): number {
  const target = new Date(expiryDate);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}
