import express from "express";
import cors from "cors";
import crypto from "crypto";
import pg from "pg";
import path from "path";
import { promises as fs, existsSync, readFileSync } from "fs";
import { fileURLToPath } from "url";

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

// Optional local .env loader (does not override real environment variables)
const ENV_PATH = path.join(ROOT, ".env");
if (existsSync(ENV_PATH)) {
  const envContent = readFileSync(ENV_PATH, "utf-8");
  for (const line of envContent.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (key && process.env[key] === undefined) process.env[key] = val;
  }
}

const BUNDLED_DB_PATH = path.join(ROOT, "data", "uprightlink-db.json");
const IS_VERCEL = Boolean(process.env.VERCEL);
const DATA_DIR = IS_VERCEL ? "/tmp" : path.join(ROOT, "data");
const DB_PATH = path.join(DATA_DIR, "uprightlink-db.json");
const DIST_DIR = path.join(ROOT, "dist");
const DATABASE_URL = String(process.env.DATABASE_URL || "").trim();
const pgPool = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      ssl: /localhost|127\.0\.0\.1/.test(DATABASE_URL) ? false : { rejectUnauthorized: false },
      max: 5,
    })
  : null;
let pgInitialized = false;

async function initPgTable() {
  if (!pgPool || pgInitialized) return;
  await pgPool.query(`
    CREATE TABLE IF NOT EXISTS uprightlink_state (
      id TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  pgInitialized = true;
}

async function saveDbState(state) {
  if (pgPool) {
    await initPgTable();
    await pgPool.query(
      `INSERT INTO uprightlink_state (id, payload, updated_at)
       VALUES ('main', $1::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
      [JSON.stringify(state)]
    );
    return;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_PATH, JSON.stringify(state, null, 2), "utf-8");
}

const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const revokedTokens = new Set();

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!password || !storedHash || typeof storedHash !== "string") return false;
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(String(password), salt, 64);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function isSuperAdminUser(u) {
  return Boolean(u && (u.id === "usr-admin-1" || u.isSuperAdmin === true));
}

function publicUser(u) {
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    email: u.email,
    role: u.role,
    isSuperAdmin: isSuperAdminUser(u),
    active: u.active !== false,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt || u.createdAt,
  };
}

function issueToken(userId) {
  const payload = {
    uid: userId,
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS,
    jti: crypto.randomBytes(12).toString("hex"),
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

function parseBearerToken(req) {
  const auth = String(req.headers.authorization || "");
  if (!auth.startsWith("Bearer ")) return "";
  return auth.slice(7).trim();
}

function verifyTokenPayload(token) {
  if (!token || revokedTokens.has(token)) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac("sha256", SESSION_SECRET).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf-8"));
    if (!payload?.uid || !payload?.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function ensureAuthUsers(state) {
  let dirty = false;
  if (!Array.isArray(state.authUsers)) {
    state.authUsers = [];
    dirty = true;
  }
  const hasActiveAdmin = state.authUsers.some((u) => u.role === "Admin" && u.active !== false);
  if (!hasActiveAdmin && process.env.ADMIN_PASSWORD) {
    const now = new Date().toISOString();
    state.authUsers.push({
      id: "usr-admin-1",
      name: String(process.env.ADMIN_NAME || "Upright Link Admin").trim(),
      username: String(process.env.ADMIN_USERNAME || "admin").trim(),
      email: String(process.env.ADMIN_EMAIL || "admin@uprightlink.com").trim().toLowerCase(),
      role: "Admin",
      isSuperAdmin: true,
      active: true,
      passwordHash: hashPassword(process.env.ADMIN_PASSWORD),
      createdAt: now,
      updatedAt: now,
    });
    dirty = true;
  }
  const existingSuper = state.authUsers.find((u) => isSuperAdminUser(u));
  if (existingSuper) {
    if (existingSuper.isSuperAdmin !== true) {
      existingSuper.isSuperAdmin = true;
      dirty = true;
    }
  } else {
    const firstActiveAdmin = state.authUsers.find((u) => u.role === "Admin" && u.active !== false);
    if (firstActiveAdmin) {
      firstActiveAdmin.isSuperAdmin = true;
      dirty = true;
    }
  }
  return dirty;
}

async function resolveAuthUser(req) {
  const token = parseBearerToken(req);
  const payload = verifyTokenPayload(token);
  if (!payload) return null;
  const state = await ensureDb();
  const user = (state.authUsers || []).find((u) => u.id === payload.uid && u.active !== false);
  return user || null;
}

async function requireStaff(req, res, next) {
  const user = await resolveAuthUser(req);
  if (!user) return res.status(401).json({ error: "Authentication required. Please sign in." });
  req.authUser = user;
  next();
}

async function requireAdmin(req, res, next) {
  const user = await resolveAuthUser(req);
  if (!user) return res.status(401).json({ error: "Authentication required. Please sign in." });
  if (user.role !== "Admin") return res.status(403).json({ error: "Admin permission required." });
  req.authUser = user;
  next();
}

async function requireSuperAdmin(req, res, next) {
  const user = await resolveAuthUser(req);
  if (!user) return res.status(401).json({ error: "Authentication required. Please sign in." });
  if (!isSuperAdminUser(user)) {
    return res.status(403).json({ error: "Only the primary account owner can manage other staff accounts." });
  }
  req.authUser = user;
  next();
}

const PACKAGES = [
  {
    id: "pkg-15",
    name: "UPRIGHT-15Mbps",
    displayName: "Starter Home 15",
    speedMbps: 15,
    bdixSpeedMbps: 100,
    cacheSpeedMbps: 100,
    monthlyPrice: 500,
    otcFee: 500,
    type: "Home",
    popular: false,
    tagline: "Reliable everyday browsing, classes & social media.",
    taglineBn: "দৈনন্দিন ব্রাউজিং, অনলাইন ক্লাস ও সোশ্যাল মিডিয়ার জন্য সেরা।",
    features: [
      "15 Mbps Dedicated Fiber Optic",
      "100 Mbps BDIX & FTP Server Speed",
      "Buffer-Free YouTube & Facebook Cache",
      "Unlimited Data — Zero FUP Cap",
      "24/7 Phone & WhatsApp Support",
    ],
    featuresBn: [
      "১৫ Mbps ডেডিকেটেড ফাইবার অপটিক",
      "১০০ Mbps BDIX ও FTP সার্ভার স্পিড",
      "বাফার-ফ্রি YouTube ও Facebook ক্যাশ",
      "আনলিমিটেড ডেটা — কোনো সীমা নেই",
      "২৪/৭ ফোন ও হোয়াটসঅ্যাপ সাপোর্ট",
    ],
    staticIpAvailable: false,
    createdAt: "2026-08-30",
  },
  {
    id: "pkg-25",
    name: "UPRIGHT-25Mbps",
    displayName: "Family Plus 25",
    speedMbps: 25,
    bdixSpeedMbps: 100,
    cacheSpeedMbps: 100,
    monthlyPrice: 800,
    otcFee: 500,
    type: "Home",
    popular: true,
    tagline: "Our bestseller for HD streaming, families & smooth gaming.",
    taglineBn: "পরিবারের সবার এইচডি স্ট্রিমিং ও গেমিংয়ের জন্য সবচেয়ে জনপ্রিয়।",
    features: [
      "25 Mbps Symmetrical Fiber Speed",
      "100 Mbps BDIX, GGC & FNA Cache",
      "Low-Ping Routing for Popular Games",
      "Supports 5–8 Simultaneous Devices",
      "Same-Day Technician Support",
    ],
    featuresBn: [
      "২৫ Mbps সিমেট্রিক্যাল ফাইবার স্পিড",
      "১০০ Mbps BDIX, GGC ও FNA ক্যাশ",
      "গেমিংয়ের জন্য লো-পিং রাউটিং",
      "একসাথে ৫–৮টি ডিভাইসে স্মুথ স্পিড",
      "একই দিনে টেকনিশিয়ান সাপোর্ট",
    ],
    staticIpAvailable: false,
    createdAt: "2026-08-30",
  },
  {
    id: "pkg-50",
    name: "UPRIGHT-50mbps",
    displayName: "Turbo Stream 50",
    speedMbps: 50,
    bdixSpeedMbps: 100,
    cacheSpeedMbps: 100,
    monthlyPrice: 1200,
    otcFee: 0,
    type: "Home",
    popular: false,
    tagline: "Built for 4K TV, remote work, creators & power homes.",
    taglineBn: "৪কে টিভি, ওয়ার্ক ফ্রম হোম ও কনটেন্ট ক্রিয়েটরদের জন্য দারুণ।",
    features: [
      "50 Mbps High-Speed FTTH Fiber",
      "100 Mbps BDIX & Local Cache",
      "Zero OTC / Free Standard Setup",
      "Priority Ticket Resolution (2h SLA)",
      "Optional Public Real/Static IP",
    ],
    featuresBn: [
      "৫০ Mbps হাই-স্পিড FTTH ফাইবার",
      "১০০ Mbps BDIX ও লোকাল ক্যাশ",
      "ফ্রি স্ট্যান্ডার্ড সেটআপ (OTC ০ টাকা)",
      "প্রায়োরিটি সাপোর্ট (২ ঘণ্টায় সমাধান)",
      "ঐচ্ছিক পাবলিক রিয়েল/স্ট্যাটিক আইপি",
    ],
    staticIpAvailable: true,
    createdAt: "2026-08-30",
  },
  {
    id: "pkg-80",
    name: "UPRIGHT-80mbps",
    displayName: "Ultra Pro 80",
    speedMbps: 80,
    bdixSpeedMbps: 150,
    cacheSpeedMbps: 150,
    monthlyPrice: 1500,
    otcFee: 0,
    type: "Corporate",
    popular: false,
    tagline: "Maximum uptime & throughput for offices, agencies & studios.",
    taglineBn: "অফিস, এজেন্সি, স্টুডিও ও বড় পরিবারের জন্য সর্বোচ্চ পারফরম্যান্স।",
    features: [
      "80 Mbps Ultra Fiber (99.8% Uptime)",
      "150 Mbps BDIX & Dedicated Cache Route",
      "Free Fiber Setup & Router Tuning",
      "Static IP Ready & Remote Monitoring",
      "Dedicated Account & NOC Engineer",
    ],
    featuresBn: [
      "৮০ Mbps আল্ট্রা ফাইবার (৯৯.৮% আপটাইম)",
      "১৫০ Mbps BDIX ও ডেডিকেটেড ক্যাশ রাউট",
      "ফ্রি ফাইবার সেটআপ ও রাউটার টিউনিং",
      "স্ট্যাটিক আইপি ও রিমোট মনিটরিং সুবিধা",
      "ডেডিকেটেড অ্যাকাউন্ট ও NOC ইঞ্জিনিয়ার",
    ],
    staticIpAvailable: true,
    createdAt: "2026-08-30",
  },
];

const RAW_CUSTOMERS = [
  { cid: 101, name: "Ariful Islam", user: "ariful101", phone: "01700-000101", pkg: "pkg-25", zone: "Sector 7 Main Road", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 5, due: 0, adv: 0, exp: "2027-01-25", dl: 142.8, ul: 28.4 },
  { cid: 102, name: "Farhana Yasmin", user: "farhana102", phone: "01700-000102", pkg: "pkg-15", zone: "Station Road", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 1, due: 500, adv: 0, exp: "2027-01-08", dl: 88.2, ul: 14.1 },
  { cid: 103, name: "Mahmudul Hasan", user: "mahmud103", phone: "01700-000103", pkg: "pkg-50", zone: "Hospital Para", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 10, due: 0, adv: 1200, exp: "2027-02-10", dl: 312.5, ul: 64.0, staticIp: "10.30.10.21" },
  { cid: 104, name: "Nusrat Jahan", user: "nusrat104", phone: "01700-000104", pkg: "pkg-15", zone: "Bazar Gate", status: "Active", online: false, type: "Home", cable: "Cat 6", cycle: 1, due: 500, adv: 0, exp: "2027-01-12", dl: 41.3, ul: 6.7 },
  { cid: 105, name: "Rashedul Karim", user: "rashed105", phone: "01700-000105", pkg: "pkg-25", zone: "College Road", status: "Expired", online: false, type: "Home", cable: "Fiber Optic", cycle: 1, due: 800, adv: 0, exp: "2026-12-28", dl: 96.4, ul: 12.2 },
  { cid: 106, name: "Sadia Afrin", user: "sadia106", phone: "01700-000106", pkg: "pkg-15", zone: "Green Valley", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 5, due: 0, adv: 0, exp: "2027-01-30", dl: 118.6, ul: 19.3 },
  { cid: 107, name: "Kamrul Hossain", user: "kamrul107", phone: "01700-000107", pkg: "pkg-15", zone: "Sector 7 Main Road", status: "Expired", online: false, type: "Home", cable: "Cat 6", cycle: 1, due: 1000, adv: 0, exp: "2026-12-19", dl: 22.9, ul: 3.1 },
  { cid: 108, name: "Tasnim Chowdhury", user: "tasnim108", phone: "01700-000108", pkg: "pkg-15", zone: "Station Road", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 15, due: 0, adv: 0, exp: "2027-01-18", dl: 165.4, ul: 25.0 },
  { cid: 109, name: "Rakibul Islam", user: "rakib109", phone: "01700-000109", pkg: "pkg-15", zone: "New Market Area", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 1, due: 500, adv: 0, exp: "2027-01-06", dl: 74.0, ul: 9.8 },
  { cid: 110, name: "Mehedi Hasan", user: "mehedi110", phone: "01700-000110", pkg: "pkg-25", zone: "Hospital Para", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 10, due: 0, adv: 0, exp: "2027-01-29", dl: 204.2, ul: 41.6 },
  { cid: 111, name: "Sharmin Akter", user: "sharmin111", phone: "01700-000111", pkg: "pkg-15", zone: "Lake View Block", status: "Expired", online: false, type: "Home", cable: "Fiber Optic", cycle: 1, due: 500, adv: 0, exp: "2026-12-30", dl: 58.1, ul: 8.4 },
  { cid: 112, name: "Apex Studio BD", user: "apex112", phone: "01700-000112", pkg: "pkg-80", zone: "New Market Area", status: "Active", online: true, type: "Corporate", cable: "Fiber Optic", cycle: 1, due: 0, adv: 1500, exp: "2027-02-01", dl: 782.6, ul: 294.2, staticIp: "103.86.10.42", remote: true },
  { cid: 113, name: "Jahangir Alam", user: "jahangir113", phone: "01700-000113", pkg: "pkg-15", zone: "Bazar Gate", status: "Deactive", online: false, type: "Home", cable: "Cat 5", cycle: 1, due: 500, adv: 0, exp: "2026-11-28", dl: 0, ul: 0 },
  { cid: 114, name: "Sumaiya Rahman", user: "sumaiya114", phone: "01700-000114", pkg: "pkg-15", zone: "College Road", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 5, due: 0, adv: 0, exp: "2027-01-22", dl: 93.7, ul: 17.5 },
  { cid: 115, name: "Nazmul Huda", user: "nazmul115", phone: "01700-000115", pkg: "pkg-50", zone: "Sector 7 Main Road", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 1, due: 1200, adv: 0, exp: "2027-01-09", dl: 410.1, ul: 82.9, staticIp: "10.30.10.55" },
  { cid: 116, name: "Anika Tabassum", user: "anika116", phone: "01700-000116", pkg: "pkg-15", zone: "Green Valley", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 20, due: 0, adv: 0, exp: "2027-01-20", dl: 132.9, ul: 22.0 },
  { cid: 117, name: "Bright Pharma Ltd", user: "bright117", phone: "01700-000117", pkg: "pkg-80", zone: "Hospital Para", status: "Active", online: true, type: "Corporate", cable: "Fiber Optic", cycle: 1, due: 1500, adv: 0, exp: "2027-01-10", dl: 620.3, ul: 185.7, staticIp: "103.86.10.58", remote: true },
  { cid: 118, name: "Shakil Ahmed", user: "shakil118", phone: "01700-000118", pkg: "pkg-15", zone: "Station Road", status: "Expired", online: false, type: "Home", cable: "Cat 6", cycle: 1, due: 500, adv: 0, exp: "2026-12-26", dl: 44.2, ul: 5.9 },
  { cid: 119, name: "Tania Sultana", user: "tania119", phone: "01700-000119", pkg: "pkg-25", zone: "Lake View Block", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 15, due: 0, adv: 0, exp: "2027-01-27", dl: 179.4, ul: 31.2 },
  { cid: 120, name: "Imtiaz Hossain", user: "imtiaz120", phone: "01700-000120", pkg: "pkg-15", zone: "Bazar Gate", status: "Free", online: true, type: "Home", cable: "Fiber Optic", cycle: 1, due: 0, adv: 0, exp: "2099-12-31", dl: 62.5, ul: 11.4, free: true },
  { cid: 121, name: "Habibur Rahman", user: "habib121", phone: "01700-000121", pkg: "pkg-15", zone: "College Road", status: "Disabled", online: false, type: "Home", cable: "Cat 5", cycle: 1, due: 1500, adv: 0, exp: "2026-11-15", dl: 0, ul: 0 },
  { cid: 122, name: "Mim Akter", user: "mim122", phone: "01700-000122", pkg: "pkg-15", zone: "New Market Area", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 10, due: 500, adv: 0, exp: "2027-01-11", dl: 104.8, ul: 16.3 },
  { cid: 123, name: "Sajidul Islam", user: "sajid123", phone: "01700-000123", pkg: "pkg-50", zone: "Green Valley", status: "Active", online: false, type: "Home", cable: "Fiber Optic", cycle: 5, due: 0, adv: 0, exp: "2027-01-24", dl: 298.0, ul: 54.6 },
  { cid: 124, name: "Rubel Mia", user: "rubel124", phone: "01700-000124", pkg: "pkg-15", zone: "Station Road", status: "Left", online: false, type: "Home", cable: "Cat 5", cycle: 1, due: 0, adv: 0, exp: "2026-10-30", dl: 0, ul: 0 },
  { cid: 125, name: "Khadiza Begum", user: "khadiza125", phone: "01700-000125", pkg: "pkg-15", zone: "Sector 7 Main Road", status: "Deactive", online: false, type: "Home", cable: "Cat 6", cycle: 1, due: 1000, adv: 0, exp: "2026-12-05", dl: 0, ul: 0 },
  { cid: 126, name: "Cloud Desk Agency", user: "clouddesk126", phone: "01700-000126", pkg: "pkg-80", zone: "Sector 7 Main Road", status: "Active", online: true, type: "Corporate", cable: "Fiber Optic", cycle: 1, due: 0, adv: 0, exp: "2027-01-31", dl: 912.4, ul: 368.1, staticIp: "103.86.10.77", remote: true },
  { cid: 127, name: "Faisal Mahmud", user: "faisal127", phone: "01700-000127", pkg: "pkg-25", zone: "College Road", status: "Expired", online: false, type: "Home", cable: "Fiber Optic", cycle: 1, due: 800, adv: 0, exp: "2026-12-27", dl: 112.1, ul: 20.5 },
  { cid: 128, name: "Zarin Tasnim", user: "zarin128", phone: "01700-000128", pkg: "pkg-15", zone: "Lake View Block", status: "Active", online: true, type: "Home", cable: "Fiber Optic", cycle: 1, due: 500, adv: 0, exp: "2027-01-05", dl: 77.6, ul: 10.9 },
];

const TECH_NAMES = ["Rafiq Hasan", "Tanvir Alam", "Sajjad Hossain", "Imran Khan"];

function addDaysIso(dateStr, days) {
  const base = new Date(dateStr);
  if (Number.isNaN(base.getTime())) {
    const f = new Date("2027-01-01T12:00:00Z");
    f.setDate(f.getDate() + days);
    return f.toISOString().slice(0, 10);
  }
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}

function createSeed() {
  const pkgMap = new Map(PACKAGES.map((p) => [p.id, p]));
  const customers = RAW_CUSTOMERS.map((r, idx) => {
    const pkg = pkgMap.get(r.pkg) || PACKAGES[0];
    const hex = (10 + idx).toString(16).toUpperCase().padStart(2, "0");
    return {
      id: `cust-${r.cid}`,
      cid: r.cid,
      code: `UP${r.cid}`,
      username: r.user,
      fullName: r.name,
      phone: r.phone,
      email: `${r.user}@example.com`,
      address: `House ${12 + idx}, ${r.zone}`,
      buildingName: r.type === "Corporate" ? `${r.name} Plaza` : `House ${12 + idx}`,
      zone: r.zone,
      boxName: `TJ-${String((idx % 6) + 1).padStart(2, "0")}`,
      packageId: pkg.id,
      packageName: pkg.name,
      monthlyFee: r.free ? 0 : pkg.monthlyPrice,
      customerType: r.type,
      cableType: r.cable,
      status: r.status,
      isOnline: r.online,
      isFreeClient: Boolean(r.free),
      hasStaticIp: Boolean(r.staticIp),
      staticIp: r.staticIp || "",
      hasRemoteAccess: Boolean(r.remote),
      assignedIp: r.online ? `10.10.${(idx % 4) + 1}.${20 + idx}` : "0.0.0.0",
      macAddress: `A4:2B:8C:10:F${idx % 10}:${hex}`,
      billingCycle: r.cycle,
      joiningDate: "2026-08-30",
      expiryDate: r.exp,
      extendedDays: r.status === "Expired" ? 2 : 0,
      dueAmount: r.due,
      advanceAmount: r.adv,
      permanentDiscount: r.free ? pkg.monthlyPrice : 0,
      downloadGb: r.dl,
      uploadGb: r.ul,
      onlineFor: r.online ? `${(idx % 18) + 2}h:${(idx * 7) % 60}m` : "Offline",
      lastLinkUp: r.online ? "2027-01-01T06:15:00Z" : "2026-12-29T18:40:00Z",
      lastSyncAt: "2027-01-01T06:00:00Z",
      technicianName: TECH_NAMES[idx % TECH_NAMES.length],
      remarks: r.free ? "Complimentary demo POP account" : r.type === "Corporate" ? "Priority SLA client" : "Regular fiber subscriber",
    };
  });

  return {
    packages: PACKAGES,
    customers,
    payments: [
      { id: "pay-1", receiptNo: "UL-2027-1014", customerId: "cust-101", cid: 101, customerCode: "UP101", customerName: "Ariful Islam", packageName: "UPRIGHT-25Mbps", billMonth: "January 2027", amount: 800, discount: 0, method: "bKash Send Money", trxId: "BK9A42K1P0", collectedBy: "Self-Care Portal", description: "Monthly bill payment via bKash", source: "Customer Portal", createdAt: "2027-01-01T05:55:00Z" },
      { id: "pay-2", receiptNo: "UL-2027-1013", customerId: "cust-103", cid: 103, customerCode: "UP103", customerName: "Mahmudul Hasan", packageName: "UPRIGHT-50mbps", billMonth: "January 2027", amount: 1200, discount: 0, method: "SSLCommerz", trxId: "SSL7842091", collectedBy: "Quick Pay", description: "Advance renewal via Card/SSLCommerz", source: "Quick Pay", createdAt: "2027-01-01T04:10:00Z" },
      { id: "pay-3", receiptNo: "UL-2027-1012", customerId: "cust-112", cid: 112, customerCode: "UP112", customerName: "Apex Studio BD", packageName: "UPRIGHT-80mbps", billMonth: "January 2027", amount: 1500, discount: 0, method: "TallyPay QR", trxId: "TPQR99124", collectedBy: "Admin Desk", description: "Corporate fiber bill via TallyPay QR", source: "Admin Desk", createdAt: "2026-12-31T16:04:00Z" },
      { id: "pay-4", receiptNo: "UL-2027-1011", customerId: "cust-106", cid: 106, customerCode: "UP106", customerName: "Sadia Afrin", packageName: "UPRIGHT-15Mbps", billMonth: "January 2027", amount: 500, discount: 0, method: "Nagad Send Money", trxId: "NGD55402X", collectedBy: "Quick Pay", description: "Bill payment via Nagad Send Money", source: "Quick Pay", createdAt: "2026-12-31T11:25:00Z" },
      { id: "pay-5", receiptNo: "UL-2027-1010", customerId: "cust-108", cid: 108, customerCode: "UP108", customerName: "Tasnim Chowdhury", packageName: "UPRIGHT-15Mbps", billMonth: "January 2027", amount: 500, discount: 0, method: "Cash", trxId: "CASH-1010", collectedBy: "Upright Link Desk", description: "Office cash collection", source: "Admin Desk", createdAt: "2026-12-31T08:45:00Z" },
      { id: "pay-6", receiptNo: "UL-2027-1009", customerId: "cust-110", cid: 110, customerCode: "UP110", customerName: "Mehedi Hasan", packageName: "UPRIGHT-25Mbps", billMonth: "January 2027", amount: 800, discount: 0, method: "Rocket", trxId: "RKT301988", collectedBy: "Customer Portal", description: "Monthly bill via Rocket", source: "Customer Portal", createdAt: "2026-12-30T15:30:00Z" },
      { id: "pay-7", receiptNo: "UL-2027-1008", customerId: "cust-114", cid: 114, customerCode: "UP114", customerName: "Sumaiya Rahman", packageName: "UPRIGHT-15Mbps", billMonth: "January 2027", amount: 500, discount: 0, method: "bKash Send Money", trxId: "BK8J21LM9", collectedBy: "Quick Pay", description: "Bill payment via bKash", source: "Quick Pay", createdAt: "2026-12-30T09:12:00Z" },
      { id: "pay-8", receiptNo: "UL-2027-1007", customerId: "cust-119", cid: 119, customerCode: "UP119", customerName: "Tania Sultana", packageName: "UPRIGHT-25Mbps", billMonth: "January 2027", amount: 800, discount: 0, method: "bKash Send Money", trxId: "BK7Q90ZA2", collectedBy: "Customer Portal", description: "Monthly renewal via bKash", source: "Customer Portal", createdAt: "2026-12-29T18:20:00Z" },
      { id: "pay-9", receiptNo: "UL-2027-1006", customerId: "cust-123", cid: 123, customerCode: "UP123", customerName: "Sajidul Islam", packageName: "UPRIGHT-50mbps", billMonth: "January 2027", amount: 1200, discount: 0, method: "Nagad Send Money", trxId: "NGD44108Q", collectedBy: "Quick Pay", description: "Bill payment via Nagad", source: "Quick Pay", createdAt: "2026-12-29T14:05:00Z" },
      { id: "pay-10", receiptNo: "UL-2027-1005", customerId: "cust-126", cid: 126, customerCode: "UP126", customerName: "Cloud Desk Agency", packageName: "UPRIGHT-80mbps", billMonth: "January 2027", amount: 1500, discount: 0, method: "Cash", trxId: "CASH-1005", collectedBy: "Upright Link Desk", description: "Monthly corporate invoice settlement", source: "Admin Desk", createdAt: "2026-12-28T10:30:00Z" },
      { id: "pay-11", receiptNo: "UL-2027-1004", customerId: "cust-116", cid: 116, customerCode: "UP116", customerName: "Anika Tabassum", packageName: "UPRIGHT-15Mbps", billMonth: "January 2027", amount: 500, discount: 0, method: "Upay", trxId: "UPY771230", collectedBy: "Quick Pay", description: "Bill payment via Upay", source: "Quick Pay", createdAt: "2026-12-28T07:15:00Z" },
      { id: "pay-12", receiptNo: "UL-2027-1003", customerId: "cust-101", cid: 101, customerCode: "UP101", customerName: "Ariful Islam", packageName: "UPRIGHT-25Mbps", billMonth: "December 2026", amount: 800, discount: 0, method: "bKash Send Money", trxId: "BK5M11CD8", collectedBy: "Customer Portal", description: "December monthly renewal", source: "Customer Portal", createdAt: "2026-12-01T11:40:00Z" },
    ],
    requests: [
      { id: "req-1", trackingCode: "REQ-2027-001", fullName: "Nafis Rahman", phone: "01700-112233", email: "nafis@example.com", customerType: "Home", packageId: "pkg-25", packageName: "UPRIGHT-25Mbps", monthlyFee: 800, cableType: "Fiber Optic", zone: "Sector 7 Main Road", buildingName: "Rose Garden Apt", address: "House 21, Flat 4B, Sector 7 Main Road", preferredSlot: "Morning (10 AM – 1 PM)", note: "Please bring dual-band router setup info.", status: "Pending", createdAt: "2027-01-01T04:20:00Z" },
      { id: "req-2", trackingCode: "REQ-2027-002", fullName: "Delta Soft Solutions", phone: "01700-223344", email: "it@deltasoft.example.com", customerType: "Corporate", packageId: "pkg-80", packageName: "UPRIGHT-80mbps", monthlyFee: 1500, cableType: "Fiber Optic", zone: "New Market Area", buildingName: "City Trade Tower", address: "Floor 5, Suite 504, New Market Area", preferredSlot: "Afternoon (2 PM – 6 PM)", note: "Need Static IP quote along with FTTH line.", status: "Pending", createdAt: "2026-12-31T15:10:00Z" },
      { id: "req-3", trackingCode: "REQ-2027-003", fullName: "Lamia Kabir", phone: "01700-334455", email: "lamia@example.com", customerType: "Home", packageId: "pkg-15", packageName: "UPRIGHT-15Mbps", monthlyFee: 500, cableType: "Fiber Optic", zone: "Green Valley", buildingName: "Shapla Villa", address: "Road 4, House 8, Green Valley", preferredSlot: "Morning (10 AM – 1 PM)", note: "Ground floor installation.", status: "Scheduled", createdAt: "2026-12-30T10:00:00Z" },
      { id: "req-4", trackingCode: "REQ-2027-004", fullName: "Ashraful Haque", phone: "01700-445566", email: "ashraf@example.com", customerType: "Home", packageId: "pkg-50", packageName: "UPRIGHT-50mbps", monthlyFee: 1200, cableType: "Fiber Optic", zone: "Hospital Para", buildingName: "Hashem Mansion", address: "3rd Floor, Hospital Para", preferredSlot: "Evening (6 PM – 9 PM)", note: "Approved and activated.", status: "Approved", createdCustomerCode: "UP115", createdAt: "2026-12-27T09:15:00Z" },
    ],
    tickets: [
      { id: "tkt-1", ticketCode: "TKT-2027-0105", customerCode: "UP104", customerName: "Nusrat Jahan", phone: "01700-000104", category: "Problem", issueCode: "Optical LOS / Red Light", priority: "Urgent", subject: "ONU showing blinking red LOS light", description: "Internet stopped working since morning. Red LOS light is blinking on the fiber ONU box.", status: "Open", assignedTo: "Unassigned", resolutionNote: "", createdAt: "2027-01-01T03:45:00Z", updatedAt: "2027-01-01T03:45:00Z" },
      { id: "tkt-2", ticketCode: "TKT-2027-0104", customerCode: "UP115", customerName: "Nazmul Huda", phone: "01700-000115", category: "Problem", issueCode: "High Latency", priority: "High", subject: "Ping spike during evening gaming", description: "Getting 120ms+ latency on Singapore servers after 8 PM.", status: "Assigned", assignedTo: "Sajjad Hossain (NOC)", resolutionNote: "Checking upstream route optimization.", createdAt: "2026-12-31T17:10:00Z", updatedAt: "2026-12-31T18:00:00Z" },
      { id: "tkt-3", ticketCode: "TKT-2027-0103", customerCode: "UP101", customerName: "Ariful Islam", phone: "01700-000101", category: "Info", issueCode: "Package Upgrade", priority: "Normal", subject: "Interested in upgrading to 50 Mbps", description: "Please share if zero OTC applies for upgrading from 25 Mbps to 50 Mbps.", status: "Open", assignedTo: "Imran Khan (Support Desk)", resolutionNote: "", createdAt: "2026-12-31T12:20:00Z", updatedAt: "2026-12-31T12:20:00Z" },
      { id: "tkt-4", ticketCode: "TKT-2027-0102", customerCode: "UP102", customerName: "Farhana Yasmin", phone: "01700-000102", category: "Info", issueCode: "House Shift", priority: "Normal", subject: "Shifting apartment next week", description: "Moving to Road 3 inside Station Road zone on 7 Jan 2027.", status: "In Progress", assignedTo: "Tanvir Alam (Fiber Team)", resolutionNote: "Survey scheduled for 6 Jan morning.", createdAt: "2026-12-30T09:00:00Z", updatedAt: "2026-12-31T08:00:00Z" },
      { id: "tkt-5", ticketCode: "TKT-2027-0101", customerCode: "UP112", customerName: "Apex Studio BD", phone: "01700-000112", category: "Problem", issueCode: "Wifi Router Problem", priority: "Low", subject: "5GHz channel interference check", description: "Requested remote optimization of office Wi-Fi 6 router channel width.", status: "Closed", assignedTo: "Sajjad Hossain (NOC)", resolutionNote: "Switched to Channel 149 (80MHz). Client confirmed full 80 Mbps wireless.", createdAt: "2026-12-29T07:10:00Z", updatedAt: "2026-12-29T09:05:00Z" },
      { id: "tkt-6", ticketCode: "TKT-2027-0100", customerCode: "UP109", customerName: "Rakibul Islam", phone: "01700-000109", category: "Connection", issueCode: "Reopen Connection", priority: "Normal", subject: "Reconnect line after vacation", description: "Returned home and cleared dues; please verify port status.", status: "Closed", assignedTo: "Rafiq Hasan (Field Lead)", resolutionNote: "Line synced on MikroTik and confirmed online.", createdAt: "2026-12-28T13:00:00Z", updatedAt: "2026-12-28T14:15:00Z" },
    ],
    smsLogs: [
      { id: "sms-1", recipientCode: "UP105", phone: "01700-000105", message: "Dear Rashedul, your Upright Link line UP105 expired. Pay BDT 800 online to stay connected.", smsType: "Expiry Reminder", cost: 0.45, status: "Delivered", createdAt: "2027-01-01T03:00:00Z" },
      { id: "sms-2", recipientCode: "UP101", phone: "01700-000101", message: "Thank you! BDT 800 received for UP101 (UL-2027-1014). Valid until 25 Jan 2027.", smsType: "Payment Receipt", cost: 0.45, status: "Delivered", createdAt: "2027-01-01T05:56:00Z" },
      { id: "sms-3", recipientCode: "UP104", phone: "01700-000104", message: "Support token TKT-2027-0105 created for Optical LOS. Our team will contact you shortly.", smsType: "Ticket Update", cost: 0.45, status: "Sent", createdAt: "2027-01-01T03:46:00Z" },
      { id: "sms-4", recipientCode: "UP107", phone: "01700-000107", message: "Reminder: Upright Link UP107 has BDT 1,000 due. Pay via bKash/Nagad at our Quick Pay portal.", smsType: "Expiry Reminder", cost: 0.45, status: "Delivered", createdAt: "2026-12-31T06:00:00Z" },
    ],
    zones: [
      { id: "z-1", name: "Sector 7 Main Road", nameBn: "সেক্টর ৭ মেইন রোড", popName: "Upright Link", availability: "Live Fiber", fiberReady: true, installTime: "Same Day", activeClients: 42, landmarks: "Main Circle, Bank Lane, Central Mosque" },
      { id: "z-2", name: "Station Road", nameBn: "স্টেশন রোড", popName: "Upright Link", availability: "Live Fiber", fiberReady: true, installTime: "Same Day", activeClients: 31, landmarks: "Rail Crossing, Bus Stand, South Block" },
      { id: "z-3", name: "Hospital Para", nameBn: "হাসপাতাল পাড়া", popName: "Upright Link", availability: "Live Fiber", fiberReady: true, installTime: "Same Day", activeClients: 28, landmarks: "Diagnostic Center, Clinic Road" },
      { id: "z-4", name: "New Market Area", nameBn: "নিউ মার্কেট এলাকা", popName: "Upright Link", availability: "Live Fiber", fiberReady: true, installTime: "24 Hours", activeClients: 34, landmarks: "City Trade Tower, Commercial Arcade" },
      { id: "z-5", name: "College Road", nameBn: "কলেজ রোড", popName: "Upright Link", availability: "Live Fiber", fiberReady: true, installTime: "24 Hours", activeClients: 24, landmarks: "Govt College Gate, Hostel Lane" },
      { id: "z-6", name: "Green Valley", nameBn: "গ্রিন ভ্যালি", popName: "Upright Link", availability: "Live Fiber", fiberReady: true, installTime: "24 Hours", activeClients: 19, landmarks: "Residential Block A–C, Park View" },
      { id: "z-7", name: "Bazar Gate", nameBn: "বাজার গেট", popName: "Upright Link", availability: "Expanding", fiberReady: true, installTime: "48 Hours", activeClients: 15, landmarks: "East Bazar, Union Road" },
      { id: "z-8", name: "Lake View Block", nameBn: "লেক ভিউ ব্লক", popName: "Upright Link", availability: "Expanding", fiberReady: false, installTime: "2–3 Days", activeClients: 10, landmarks: "West Bridge, New Housing" },
    ],
    growth: [
      { month: "Aug 2026", activeClients: 206, delta: 0, color: "#6366F1" },
      { month: "Sep 2026", activeClients: 148, delta: -58, color: "#0EA5E9" },
      { month: "Oct 2026", activeClients: 143, delta: -5, color: "#F5820D" },
      { month: "Nov 2026", activeClients: 133, delta: -10, color: "#10B981" },
      { month: "Dec 2026", activeClients: 125, delta: -8, color: "#F59E0B" },
      { month: "Jan 2027", activeClients: 141, delta: 16, color: "#F5820D" },
    ],
    settings: {
      brandName: "Upright Link",
      tagline: "Fast Fiber. Always Upright.",
      taglineBn: "দ্রুতগতির ফাইবার। সর্বদা সচল সংযোগ।",
      helpline: "01353-046060",
      popContact: "01684246143",
      whatsapp: "8801353046060",
      email: "Uprightlink400@gmail.com",
      officeAddress: "Upright Link POP Center, Main Road, Dhaka Division",
      officeAddressBn: "আপরাইট লিংক POP সেন্টার, মেইন রোড, ঢাকা বিভাগ",
      customerCodePrefix: "UP",
      popName: "Upright Link",
      mikrotikHost: "103.86.198.xxx (Demo Mode)",
      smsBalance: 318.9,
      expiryReminderDays: 3,
      minOnlineRecharge: 100,
      captiveTitle: "Your Upright Link Connection Needs Renewal",
      captiveDescription: "Pay your bill online via bKash, Nagad, Rocket, or Card for instant automatic reconnection.",
      gateways: [
        { id: "gw-bkash", name: "bKash", method: "bKash Send Money", enabled: true, accountHint: "01353-046060", color: "#E2136E" },
        { id: "gw-nagad", name: "Nagad", method: "Nagad Send Money", enabled: true, accountHint: "01353-046060", color: "#F7941D" },
        { id: "gw-rocket", name: "Rocket", method: "Rocket", enabled: true, accountHint: "01353-046060-9", color: "#8C3494" },
        { id: "gw-upay", name: "Upay", method: "Upay", enabled: true, accountHint: "Upright Link App", color: "#00529B" },
        { id: "gw-tallypay", name: "TallyPay QR", method: "TallyPay QR", enabled: true, accountHint: "Bangla QR Active", color: "#E11D48" },
        { id: "gw-ssl", name: "SSLCommerz", method: "SSLCommerz", enabled: true, accountHint: "Cards & Banking", color: "#2563EB" },
        { id: "gw-shurjo", name: "ShurjoPay", method: "ShurjoPay", enabled: false, accountHint: "Sandbox ready", color: "#0EA5E9" },
        { id: "gw-uddokta", name: "UddoktaPay", method: "UddoktaPay", enabled: false, accountHint: "Optional MFS API", color: "#6366F1" },
      ],
    },
  };
}

let writeQueue = Promise.resolve();

async function ensureDb() {
  if (pgPool) {
    await initPgTable();
    const { rows } = await pgPool.query(
      "SELECT payload FROM uprightlink_state WHERE id = 'main' LIMIT 1"
    );
    if (rows.length > 0 && rows[0].payload) {
      const parsed = rows[0].payload;
      if (Array.isArray(parsed.payments)) {
        for (const p of parsed.payments) {
          if (!p.status) p.status = "Verified";
        }
      }
      if (ensureAuthUsers(parsed)) {
        await saveDbState(parsed);
      }
      return parsed;
    }
    const seed = createSeed();
    if (Array.isArray(seed.payments)) {
      for (const p of seed.payments) {
        if (!p.status) p.status = "Verified";
      }
    }
    ensureAuthUsers(seed);
    await saveDbState(seed);
    return seed;
  }

  try {
    let raw;
    try {
      raw = await fs.readFile(DB_PATH, "utf-8");
    } catch {
      raw = await fs.readFile(BUNDLED_DB_PATH, "utf-8");
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(DB_PATH, raw, "utf-8");
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.payments)) {
      for (const p of parsed.payments) {
        if (!p.status) p.status = "Verified";
      }
    }
    if (ensureAuthUsers(parsed)) {
      await saveDbState(parsed);
    }
    return parsed;
  } catch {
    const seed = createSeed();
    if (Array.isArray(seed.payments)) {
      for (const p of seed.payments) {
        if (!p.status) p.status = "Verified";
      }
    }
    ensureAuthUsers(seed);
    await saveDbState(seed);
    return seed;
  }
}

async function updateDb(mutator) {
  let out;
  const task = async () => {
    const state = await ensureDb();
    out = await mutator(state);
    await saveDbState(state);
  };
  writeQueue = writeQueue.then(task, task);
  await writeQueue;
  return out;
}

function attachPackageCounts(state) {
  const counts = new Map();
  for (const c of state.customers) {
    if (c.status !== "Left") counts.set(c.packageId, (counts.get(c.packageId) || 0) + 1);
  }
  return state.packages.map((p) => ({ ...p, subscriberCount: counts.get(p.id) || 0 }));
}

function applyVerifiedPaymentToCustomer(state, customer, payment) {
  const settled = payment.amount + (payment.discount || 0);
  if (customer.dueAmount >= settled) customer.dueAmount -= settled;
  else {
    customer.advanceAmount += settled - customer.dueAmount;
    customer.dueAmount = 0;
  }
  if (["Expired", "Deactive", "Pending"].includes(customer.status) && customer.dueAmount === 0) {
    customer.status = "Active";
    customer.isOnline = true;
    customer.onlineFor = "0h:01m";
    const base = new Date(customer.expiryDate) > new Date() ? customer.expiryDate : new Date().toISOString().slice(0, 10);
    customer.expiryDate = addDaysIso(base, 30);
  }
  if (state.settings.smsBalance >= 0.45) {
    state.settings.smsBalance = Number((state.settings.smsBalance - 0.45).toFixed(2));
    state.smsLogs.unshift({
      id: `sms-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      recipientCode: customer.code,
      phone: customer.phone,
      message: `Thank you! BDT ${payment.amount} verified for ${customer.code} (${payment.receiptNo}). Valid until ${customer.expiryDate}.`,
      smsType: "Payment Receipt",
      cost: 0.45,
      status: "Delivered",
      createdAt: new Date().toISOString(),
    });
  }
}

function reverseVerifiedPaymentFromCustomer(customer, payment) {
  const settled = payment.amount + (payment.discount || 0);
  if (customer.advanceAmount >= settled) {
    customer.advanceAmount -= settled;
  } else {
    const rem = settled - customer.advanceAmount;
    customer.advanceAmount = 0;
    customer.dueAmount += rem;
  }
}

function computeKpis(state) {
  const customers = state.customers;
  const activeClients = customers.filter((c) => c.status === "Active").length;
  const expiredClients = customers.filter((c) => c.status === "Expired").length;
  const deactiveClients = customers.filter((c) => c.status === "Deactive").length;
  const disabledClients = customers.filter((c) => c.status === "Disabled").length;
  const freeClients = customers.filter((c) => c.isFreeClient || c.status === "Free").length;
  const leftClients = customers.filter((c) => c.status === "Left").length;
  const pendingClients = customers.filter((c) => c.status === "Pending").length;
  const onlineClients = customers.filter((c) => c.isOnline).length;
  const offlineClients = customers.length - onlineClients;
  const billable = customers.filter((c) => !c.isFreeClient && !["Left", "Disabled", "Deactive"].includes(c.status));
  const monthlyBilled = billable.reduce((a, c) => a + c.monthlyFee, 0);
  const verifiedPayments = state.payments.filter((p) => (p.status || "Verified") === "Verified");
  const pendingList = state.payments.filter((p) => p.status === "Pending");
  const janPayments = verifiedPayments.filter((p) => p.billMonth.toLowerCase().includes("january 2027") || p.createdAt.startsWith("2027-01"));
  const monthlyCollected = janPayments.reduce((a, p) => a + p.amount, 0);
  const monthlyDiscount = janPayments.reduce((a, p) => a + (p.discount || 0), 0);
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayCollected = verifiedPayments.filter((p) => p.createdAt.slice(0, 10) === todayStr).reduce((a, p) => a + p.amount, 0);
  const totalDue = customers.reduce((a, c) => a + c.dueAmount, 0);
  const monthlyDue = Math.max(0, monthlyBilled - monthlyCollected - monthlyDiscount);
  const paidIds = new Set(janPayments.map((p) => p.customerId));

  return {
    totalClients: customers.length,
    activeClients,
    expiredClients,
    deactiveClients,
    disabledClients,
    freeClients,
    leftClients,
    pendingClients,
    newThisMonth: customers.filter((c) => c.joiningDate.startsWith("2027-01")).length,
    onlineClients,
    offlineClients,
    monthlyBilled,
    monthlyCollected,
    monthlyDue,
    previousDue: Math.max(0, totalDue - monthlyDue),
    totalDue,
    todayCollected,
    monthlyDiscount,
    collectionPercent: monthlyBilled > 0 ? Math.min(100, Number(((monthlyCollected / monthlyBilled) * 100).toFixed(1))) : 0,
    openTickets: state.tickets.filter((t) => t.status !== "Closed").length,
    pendingRequests: state.requests.filter((r) => r.status === "Pending" || r.status === "Scheduled").length,
    pendingPayments: pendingList.length,
    pendingPaymentAmount: pendingList.reduce((a, p) => a + p.amount, 0),
    billedClientCount: billable.length,
    receivedClientCount: billable.filter((c) => paidIds.has(c.id)).length,
    duesClientCount: customers.filter((c) => c.dueAmount > 0).length,
  };
}

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

// --- Auth & Account Management (Admin & Moderator) ---
app.post("/api/auth/login", async (req, res) => {
  const b = req.body || {};
  const identifier = String(b.identifier || b.username || b.email || "").trim().toLowerCase();
  const password = String(b.password || "");
  if (!identifier || !password) {
    return res.status(400).json({ error: "Please enter your ID/email and password." });
  }
  const state = await ensureDb();
  const users = state.authUsers || [];
  if (!users.some((u) => u.role === "Admin" && u.active !== false)) {
    return res.status(503).json({ error: "Admin login is not configured on this server." });
  }
  const user = users.find(
    (u) =>
      u.active !== false &&
      (String(u.username || "").toLowerCase() === identifier ||
        (Boolean(u.email) && String(u.email).toLowerCase() === identifier))
  );
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: "Invalid ID/email or password." });
  }
  const token = issueToken(user.id);
  res.json({ token, user: publicUser(user) });
});

app.get("/api/auth/me", requireStaff, async (req, res) => {
  res.json({ user: publicUser(req.authUser) });
});

app.post("/api/auth/logout", (req, res) => {
  const token = parseBearerToken(req);
  if (token) revokedTokens.add(token);
  res.json({ ok: true });
});

app.patch("/api/auth/me", requireStaff, async (req, res) => {
  const b = req.body || {};
  const currentPassword = String(b.currentPassword || "");
  const newName = b.name !== undefined ? String(b.name).trim() : undefined;
  const newUsername = b.username !== undefined ? String(b.username).trim() : undefined;
  const newEmail = b.email !== undefined ? String(b.email).trim().toLowerCase() : undefined;
  const newPassword = b.newPassword !== undefined ? String(b.newPassword) : "";

  const result = await updateDb((state) => {
    const idx = (state.authUsers || []).findIndex((u) => u.id === req.authUser.id);
    if (idx === -1) return { status: 404, error: "Account not found." };
    const user = state.authUsers[idx];

    const changingSensitive =
      (newUsername !== undefined && newUsername.toLowerCase() !== String(user.username).toLowerCase()) ||
      (newEmail !== undefined && newEmail !== String(user.email).toLowerCase()) ||
      Boolean(newPassword);

    if (changingSensitive && !verifyPassword(currentPassword, user.passwordHash)) {
      return { status: 401, error: "Current password is incorrect." };
    }
    if (newUsername !== undefined) {
      if (newUsername.length < 3 || /\s/.test(newUsername)) {
        return { status: 400, error: "Username must be at least 3 characters with no spaces." };
      }
      const dup = state.authUsers.some(
        (u) => u.id !== user.id && String(u.username).toLowerCase() === newUsername.toLowerCase()
      );
      if (dup) return { status: 409, error: "That username is already taken." };
      user.username = newUsername;
    }
    if (newEmail !== undefined) {
      if (newEmail && !newEmail.includes("@")) {
        return { status: 400, error: "Please enter a valid email address (or leave it blank)." };
      }
      if (newEmail) {
        const dup = state.authUsers.some(
          (u) => u.id !== user.id && Boolean(u.email) && String(u.email).toLowerCase() === newEmail
        );
        if (dup) return { status: 409, error: "That email is already in use." };
      }
      user.email = newEmail;
    }
    if (newName !== undefined && newName.length > 0) user.name = newName;
    if (newPassword) {
      if (newPassword.length < 6) {
        return { status: 400, error: "New password must be at least 6 characters." };
      }
      user.passwordHash = hashPassword(newPassword);
    }
    user.updatedAt = new Date().toISOString();
    return { status: 200, user: publicUser(user) };
  });

  if (result.status !== 200) return res.status(result.status).json({ error: result.error });
  res.json({ user: result.user });
});

app.get("/api/auth/users", requireSuperAdmin, async (_req, res) => {
  const state = await ensureDb();
  res.json({ users: (state.authUsers || []).map(publicUser) });
});

app.post("/api/auth/users", requireSuperAdmin, async (req, res) => {
  const b = req.body || {};
  const name = String(b.name || "").trim();
  const username = String(b.username || "").trim();
  const email = String(b.email || "").trim().toLowerCase();
  const password = String(b.password || "");
  const role = b.role === "Admin" ? "Admin" : "Moderator";

  if (!name || username.length < 3 || /\s/.test(username)) {
    return res.status(400).json({ error: "Name and username (3+ chars, no spaces) are required." });
  }
  if (email && !email.includes("@")) {
    return res.status(400).json({ error: "Please enter a valid email address (or leave it blank)." });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters." });
  }

  const result = await updateDb((state) => {
    if (!Array.isArray(state.authUsers)) state.authUsers = [];
    const dup = state.authUsers.some(
      (u) =>
        String(u.username).toLowerCase() === username.toLowerCase() ||
        (Boolean(email) && Boolean(u.email) && String(u.email).toLowerCase() === email)
    );
    if (dup) return { status: 409, error: "Username or email already exists." };
    const now = new Date().toISOString();
    const user = {
      id: `usr-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      name,
      username,
      email,
      role,
      isSuperAdmin: false,
      active: true,
      passwordHash: hashPassword(password),
      createdAt: now,
      updatedAt: now,
    };
    state.authUsers.push(user);
    return { status: 201, user: publicUser(user) };
  });

  if (result.status !== 201) return res.status(result.status).json({ error: result.error });
  res.status(201).json({ user: result.user });
});

app.patch("/api/auth/users/:id", requireSuperAdmin, async (req, res) => {
  const { id } = req.params;
  const b = req.body || {};

  const result = await updateDb((state) => {
    const user = (state.authUsers || []).find((u) => u.id === id);
    if (!user) return { status: 404, error: "User not found." };

    const targetIsSuper = isSuperAdminUser(user);
    const callerIsSuper = isSuperAdminUser(req.authUser);
    if (targetIsSuper && !callerIsSuper) {
      return { status: 404, error: "User not found." };
    }
    if (targetIsSuper && b.active === false) {
      return { status: 400, error: "Primary Super Admin cannot be disabled." };
    }
    if (targetIsSuper && b.role && b.role !== "Admin") {
      return { status: 400, error: "Primary Super Admin cannot be demoted." };
    }

    const activeAdmins = state.authUsers.filter((u) => u.role === "Admin" && u.active !== false);
    const isLastAdmin = user.role === "Admin" && user.active !== false && activeAdmins.length <= 1;

    if (b.active === false && isLastAdmin) {
      return { status: 400, error: "Cannot disable the last active Admin." };
    }
    if (b.role && b.role !== "Admin" && isLastAdmin) {
      return { status: 400, error: "Cannot demote the last active Admin." };
    }
    if (b.name !== undefined && String(b.name).trim()) user.name = String(b.name).trim();
    if (b.username !== undefined) {
      const nextU = String(b.username).trim();
      if (nextU.length < 3 || /\s/.test(nextU)) {
        return { status: 400, error: "Username must be at least 3 chars with no spaces." };
      }
      if (state.authUsers.some((u) => u.id !== user.id && String(u.username).toLowerCase() === nextU.toLowerCase())) {
        return { status: 409, error: "Username already taken." };
      }
      user.username = nextU;
    }
    if (b.email !== undefined) {
      const nextE = String(b.email).trim().toLowerCase();
      if (nextE && !nextE.includes("@")) {
        return { status: 400, error: "Please enter a valid email address (or leave it blank)." };
      }
      if (nextE && state.authUsers.some((u) => u.id !== user.id && Boolean(u.email) && String(u.email).toLowerCase() === nextE)) {
        return { status: 409, error: "Email already in use." };
      }
      user.email = nextE;
    }
    if (b.role === "Admin" || b.role === "Moderator") user.role = b.role;
    if (b.active !== undefined) user.active = Boolean(b.active);
    if (b.newPassword) {
      if (String(b.newPassword).length < 6) {
        return { status: 400, error: "Password must be at least 6 characters." };
      }
      user.passwordHash = hashPassword(b.newPassword);
    }
    user.updatedAt = new Date().toISOString();
    return { status: 200, user: publicUser(user) };
  });

  if (result.status !== 200) return res.status(result.status).json({ error: result.error });
  res.json({ user: result.user });
});

app.delete("/api/auth/users/:id", requireSuperAdmin, async (req, res) => {
  const { id } = req.params;
  if (id === req.authUser.id) {
    return res.status(400).json({ error: "You cannot delete your own active account." });
  }
  const result = await updateDb((state) => {
    const user = (state.authUsers || []).find((u) => u.id === id);
    if (!user) return { status: 404, error: "User not found." };
    if (isSuperAdminUser(user)) {
      if (!isSuperAdminUser(req.authUser)) {
        return { status: 404, error: "User not found." };
      }
      return { status: 400, error: "Primary Super Admin account cannot be removed." };
    }
    const activeAdmins = state.authUsers.filter((u) => u.role === "Admin" && u.active !== false);
    if (user.role === "Admin" && user.active !== false && activeAdmins.length <= 1) {
      return { status: 400, error: "Cannot delete the last active Admin." };
    }
    state.authUsers = state.authUsers.filter((u) => u.id !== id);
    return { status: 200 };
  });
  if (result.status !== 200) return res.status(result.status).json({ error: result.error });
  res.json({ success: true });
});

app.get("/api/state", async (_req, res) => {
  const state = await ensureDb();
  const { authUsers: _hidden, ...publicState } = state;
  res.json({
    ...publicState,
    storageMode: pgPool ? "postgresql" : "local-json",
    packages: attachPackageCounts(state),
    kpis: computeKpis(state),
  });
});

app.get("/api/packages", async (_req, res) => {
  const state = await ensureDb();
  res.json({ packages: attachPackageCounts(state) });
});

app.post("/api/packages", requireAdmin, async (req, res) => {
  const b = req.body || {};
  const speedMbps = Number(b.speedMbps || 20);
  const monthlyPrice = Number(b.monthlyPrice || 600);
  const name = String(b.name || `UPRIGHT-${speedMbps}Mbps`).trim();
  const pkg = await updateDb((state) => {
    const next = {
      id: `pkg-${Date.now()}`,
      name,
      displayName: String(b.displayName || name).trim(),
      speedMbps,
      bdixSpeedMbps: Number(b.bdixSpeedMbps || 100),
      cacheSpeedMbps: Number(b.cacheSpeedMbps || 100),
      monthlyPrice,
      otcFee: Number(b.otcFee ?? 500),
      type: b.type === "Corporate" ? "Corporate" : "Home",
      popular: Boolean(b.popular),
      tagline: String(b.tagline || "High-speed fiber broadband plan.").trim(),
      taglineBn: String(b.taglineBn || "হাই-স্পিড ফাইবার ব্রডব্যান্ড প্যাকেজ।").trim(),
      features: [`${speedMbps} Mbps Fiber Optic`, "100 Mbps BDIX & FTP", "Unlimited Data", "24/7 Support"],
      featuresBn: [`${speedMbps} Mbps ফাইবার অপটিক`, "১০০ Mbps BDIX ও FTP", "আনলিমিটেড ডেটা", "২৪/৭ সাপোর্ট"],
      staticIpAvailable: Boolean(b.staticIpAvailable),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    state.packages.push(next);
    return next;
  });
  res.status(201).json({ package: pkg });
});

app.patch("/api/packages/:id", requireAdmin, async (req, res) => {
  const { id } = req.params;
  const b = req.body || {};
  const updated = await updateDb((state) => {
    const idx = state.packages.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    const cur = state.packages[idx];
    state.packages[idx] = {
      ...cur,
      name: b.name !== undefined ? String(b.name).trim() : cur.name,
      displayName: b.displayName !== undefined ? String(b.displayName).trim() : cur.displayName,
      speedMbps: b.speedMbps !== undefined ? Number(b.speedMbps) : cur.speedMbps,
      bdixSpeedMbps: b.bdixSpeedMbps !== undefined ? Number(b.bdixSpeedMbps) : cur.bdixSpeedMbps,
      monthlyPrice: b.monthlyPrice !== undefined ? Number(b.monthlyPrice) : cur.monthlyPrice,
      otcFee: b.otcFee !== undefined ? Number(b.otcFee) : cur.otcFee,
      type: b.type === "Corporate" ? "Corporate" : b.type === "Home" ? "Home" : cur.type,
      popular: b.popular !== undefined ? Boolean(b.popular) : cur.popular,
      staticIpAvailable: b.staticIpAvailable !== undefined ? Boolean(b.staticIpAvailable) : cur.staticIpAvailable,
      tagline: b.tagline !== undefined ? String(b.tagline) : cur.tagline,
    };
    for (const c of state.customers) {
      if (c.packageId === id) {
        c.packageName = state.packages[idx].name;
        if (!c.isFreeClient) c.monthlyFee = state.packages[idx].monthlyPrice;
      }
    }
    return state.packages[idx];
  });
  if (!updated) return res.status(404).json({ error: "Package not found" });
  res.json({ package: updated });
});

app.delete("/api/packages/:id", requireAdmin, async (req, res) => {
  const { id } = req.params;
  const result = await updateDb((state) => {
    if (state.customers.some((c) => c.packageId === id && c.status !== "Left")) {
      return { ok: false, reason: "Package has active subscribers. Reassign them first." };
    }
    const before = state.packages.length;
    state.packages = state.packages.filter((p) => p.id !== id);
    return { ok: state.packages.length < before, reason: "Package not found" };
  });
  if (!result.ok) return res.status(400).json({ error: result.reason });
  res.json({ success: true });
});

app.get("/api/customers", requireStaff, async (req, res) => {
  const state = await ensureDb();
  const q = req.query;
  let list = [...state.customers];
  if (q.status && q.status !== "All") {
    if (q.status === "Online") list = list.filter((c) => c.isOnline);
    else if (q.status === "Offline") list = list.filter((c) => !c.isOnline);
    else if (q.status === "Free") list = list.filter((c) => c.isFreeClient || c.status === "Free");
    else list = list.filter((c) => c.status === q.status);
  }
  if (q.packageId && q.packageId !== "All") list = list.filter((c) => c.packageId === q.packageId);
  if (q.cableType && q.cableType !== "All") list = list.filter((c) => c.cableType === q.cableType);
  if (q.customerType && q.customerType !== "All") list = list.filter((c) => c.customerType === q.customerType);
  if (q.zone && q.zone !== "All") list = list.filter((c) => c.zone === q.zone);
  if (q.accountsStatus === "With Due") list = list.filter((c) => c.dueAmount > 0);
  if (q.accountsStatus === "Without Due") list = list.filter((c) => c.dueAmount === 0);
  if (q.accountsStatus === "With Advance") list = list.filter((c) => c.advanceAmount > 0);
  if (q.staticIpOnly === "true") list = list.filter((c) => c.hasStaticIp);
  if (q.search) {
    const s = String(q.search).trim().toLowerCase();
    list = list.filter((c) =>
      [c.cid, c.code, c.username, c.fullName, c.phone, c.buildingName, c.boxName, c.zone, c.staticIp, c.assignedIp]
        .join(" ")
        .toLowerCase()
        .includes(s)
    );
  }
  res.json({ customers: list, total: list.length });
});

app.post("/api/customers", requireStaff, async (req, res) => {
  const b = req.body || {};
  const fullName = String(b.fullName || "").trim();
  const phone = String(b.phone || "").trim();
  if (!fullName || !phone) return res.status(400).json({ error: "Name and phone required" });
  const created = await updateDb((state) => {
    const cid = state.customers.reduce((m, c) => Math.max(m, c.cid), 100) + 1;
    const prefix = state.settings.customerCodePrefix || "UP";
    const code = `${prefix}${cid}`;
    const pkg = state.packages.find((p) => p.id === b.packageId) || state.packages[0];
    const today = new Date().toISOString().slice(0, 10);
    const username = `${fullName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "user"}${cid}`;
    const customer = {
      id: `cust-${cid}`,
      cid,
      code,
      username,
      fullName,
      phone,
      email: String(b.email || `${username}@example.com`).trim(),
      address: String(b.address || b.zone || "Main Road").trim(),
      buildingName: String(b.buildingName || "New Building").trim(),
      zone: String(b.zone || state.zones[0]?.name || "Sector 7 Main Road"),
      boxName: String(b.boxName || "TJ-01"),
      packageId: pkg.id,
      packageName: pkg.name,
      monthlyFee: pkg.monthlyPrice,
      customerType: b.customerType === "Corporate" ? "Corporate" : "Home",
      cableType: b.cableType === "Cat 6" || b.cableType === "Cat 5" ? b.cableType : "Fiber Optic",
      status: "Active",
      isOnline: true,
      isFreeClient: false,
      hasStaticIp: Boolean(b.staticIp),
      staticIp: String(b.staticIp || ""),
      hasRemoteAccess: Boolean(b.hasRemoteAccess),
      assignedIp: `10.10.2.${cid % 250}`,
      macAddress: `A4:2B:8C:11:${String(cid % 99).padStart(2, "0")}:FA`,
      billingCycle: Number(b.billingCycle || 1),
      joiningDate: today,
      expiryDate: addDaysIso(today, 30),
      extendedDays: 0,
      dueAmount: pkg.monthlyPrice,
      advanceAmount: 0,
      permanentDiscount: 0,
      downloadGb: 0,
      uploadGb: 0,
      onlineFor: "0h:05m",
      lastLinkUp: new Date().toISOString(),
      lastSyncAt: new Date().toISOString(),
      technicianName: "Rafiq Hasan",
      remarks: "Added via Upright Link Admin",
    };
    state.customers.unshift(customer);
    return customer;
  });
  res.status(201).json({ customer: created });
});

app.post("/api/customers/bulk-extend", requireStaff, async (req, res) => {
  const days = Math.min(60, Math.max(1, Number(req.body?.days || 3)));
  const target = req.body?.target || "Expired";
  const count = await updateDb((state) => {
    let n = 0;
    for (const c of state.customers) {
      const match = target === "All" ? ["Active", "Expired"].includes(c.status) : c.status === target;
      if (match) {
        c.expiryDate = addDaysIso(c.expiryDate, days);
        c.extendedDays += days;
        if (c.status === "Expired") {
          c.status = "Active";
          c.isOnline = true;
        }
        n++;
      }
    }
    return n;
  });
  res.json({ updatedCount: count, days });
});

app.post("/api/customers/import", requireStaff, async (req, res) => {
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (!rows.length) return res.status(400).json({ error: "No rows provided" });
  const importedCount = await updateDb((state) => {
    let nextCid = state.customers.reduce((m, c) => Math.max(m, c.cid), 100);
    const prefix = state.settings.customerCodePrefix || "UP";
    const today = new Date().toISOString().slice(0, 10);
    let n = 0;
    for (const row of rows.slice(0, 200)) {
      const fullName = String(row.fullName || row.name || "").trim();
      const phone = String(row.phone || row.contact || "").trim();
      if (!fullName || !phone) continue;
      nextCid++;
      const pkg = state.packages.find((p) => p.name.toLowerCase() === String(row.packageName || "").toLowerCase()) || state.packages[0];
      state.customers.unshift({
        id: `cust-${nextCid}-${Date.now()}`,
        cid: nextCid,
        code: String(row.code || `${prefix}${nextCid}`).trim(),
        username: String(row.username || `user${nextCid}`).trim(),
        fullName,
        phone,
        email: String(row.email || `user${nextCid}@example.com`).trim(),
        address: String(row.address || row.zone || "Imported Address").trim(),
        buildingName: String(row.buildingName || "Imported").trim(),
        zone: String(row.zone || state.zones[0]?.name || "Sector 7 Main Road"),
        boxName: String(row.boxName || "TJ-01"),
        packageId: pkg.id,
        packageName: pkg.name,
        monthlyFee: pkg.monthlyPrice,
        customerType: row.customerType === "Corporate" ? "Corporate" : "Home",
        cableType: row.cableType === "Cat 6" || row.cableType === "Cat 5" ? row.cableType : "Fiber Optic",
        status: ["Expired", "Deactive", "Free"].includes(row.status) ? row.status : "Active",
        isOnline: row.status !== "Expired" && row.status !== "Deactive",
        isFreeClient: row.status === "Free",
        hasStaticIp: Boolean(row.staticIp),
        staticIp: String(row.staticIp || ""),
        hasRemoteAccess: false,
        assignedIp: `10.10.9.${nextCid % 250}`,
        macAddress: `A4:2B:8C:99:${String(nextCid % 99).padStart(2, "0")}:01`,
        billingCycle: 1,
        joiningDate: today,
        expiryDate: String(row.expiryDate || addDaysIso(today, 30)),
        extendedDays: 0,
        dueAmount: Number(row.dueAmount || 0),
        advanceAmount: 0,
        permanentDiscount: 0,
        downloadGb: 0,
        uploadGb: 0,
        onlineFor: "0h:01m",
        lastLinkUp: new Date().toISOString(),
        lastSyncAt: new Date().toISOString(),
        technicianName: "Imported",
        remarks: "Imported via CSV tool",
      });
      n++;
    }
    return n;
  });
  res.json({ importedCount });
});

app.patch("/api/customers/:id", requireStaff, async (req, res) => {
  const { id } = req.params;
  const b = req.body || {};
  const updated = await updateDb((state) => {
    const cur = state.customers.find((c) => c.id === id || c.code === id);
    if (!cur) return null;
    if (b.action === "syncMikrotik") {
      cur.lastSyncAt = new Date().toISOString();
      if (cur.status === "Active" || cur.status === "Free") cur.isOnline = true;
      return cur;
    }
    if (b.action === "toggleOnline") {
      cur.isOnline = !cur.isOnline;
      cur.onlineFor = cur.isOnline ? "0h:01m" : "Offline";
      return cur;
    }
    if (b.action === "extendDays") {
      const days = Math.max(1, Number(b.days || 3));
      cur.expiryDate = addDaysIso(cur.expiryDate, days);
      cur.extendedDays += days;
      if (cur.status === "Expired") {
        cur.status = "Active";
        cur.isOnline = true;
      }
      return cur;
    }
    if (b.packageId && b.packageId !== cur.packageId) {
      const pkg = state.packages.find((p) => p.id === b.packageId);
      if (pkg) {
        cur.packageId = pkg.id;
        cur.packageName = pkg.name;
        if (!cur.isFreeClient) cur.monthlyFee = pkg.monthlyPrice;
      }
    }
    if (b.status !== undefined) {
      cur.status = b.status;
      if (["Deactive", "Disabled", "Left", "Expired"].includes(b.status)) {
        cur.isOnline = false;
        cur.onlineFor = "Offline";
      }
    }
    return cur;
  });
  if (!updated) return res.status(404).json({ error: "Customer not found" });
  res.json({ customer: updated });
});

app.get("/api/lookup", async (req, res) => {
  const q = String(req.query.q || "").trim().toLowerCase();
  const digits = q.replace(/\D/g, "");
  if (!q) return res.status(400).json({ error: "Please enter Customer Code, CID, Username, or Mobile" });
  const state = await ensureDb();
  const match = state.customers.find(
    (c) =>
      c.code.toLowerCase() === q ||
      String(c.cid) === q ||
      c.username.toLowerCase() === q ||
      (digits.length >= 6 && c.phone.replace(/\D/g, "").includes(digits))
  );
  if (!match) return res.status(404).json({ error: "Customer account not found" });
  const payments = state.payments.filter((p) => p.customerId === match.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const tickets = state.tickets.filter((t) => t.customerCode === match.code).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json({ customer: match, payments, tickets });
});

app.get("/api/payments", requireStaff, async (_req, res) => {
  const state = await ensureDb();
  res.json({ payments: [...state.payments].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) });
});

app.post("/api/payments", async (req, res) => {
  const b = req.body || {};
  const customerKey = String(b.customerId || b.customerCode || "").trim();
  const amount = Number(b.amount || 0);
  const source = b.source || "Quick Pay";
  const method = b.method || "bKash Send Money";
  const isAdminDirect = source === "Admin Desk";
  const rawTrx = String(b.trxId || "").trim();

  let staffUser = null;
  if (isAdminDirect) {
    staffUser = await resolveAuthUser(req);
    if (!staffUser) {
      return res.status(401).json({ error: "Staff authentication required for direct Admin Desk payments." });
    }
  }

  if (!customerKey || amount <= 0) {
    return res.status(400).json({ error: "Valid customer and amount required" });
  }
  if (!isAdminDirect && method !== "Cash" && !rawTrx) {
    return res.status(400).json({ error: "Please enter the Transaction ID (TrxID) for verification." });
  }

  const result = await updateDb((state) => {
    const customer = state.customers.find(
      (c) => c.id === customerKey || c.code.toLowerCase() === customerKey.toLowerCase() || String(c.cid) === customerKey
    );
    if (!customer) return null;
    const now = new Date().toISOString();
    const receiptNo = `UL-2027-${1015 + state.payments.length}`;
    const trxId = rawTrx || `${method.slice(0, 2).toUpperCase()}${Math.floor(10000000 + Math.random() * 89999999)}`;
    const payment = {
      id: `pay-${Date.now()}`,
      receiptNo,
      customerId: customer.id,
      cid: customer.cid,
      customerCode: customer.code,
      customerName: customer.fullName,
      packageName: customer.packageName,
      billMonth: String(b.billMonth || "January 2027"),
      amount,
      discount: Math.max(0, Number(b.discount || 0)),
      method,
      trxId,
      senderPhone: String(b.senderPhone || "").trim(),
      collectedBy: staffUser ? `${staffUser.name} (${staffUser.role})` : String(b.collectedBy || source),
      description: `Bill payment via ${method}`,
      source,
      status: isAdminDirect ? "Verified" : "Pending",
      verifiedBy: isAdminDirect && staffUser ? `${staffUser.name} (${staffUser.role})` : undefined,
      verifiedAt: isAdminDirect ? now : undefined,
      createdAt: now,
    };

    if (isAdminDirect) {
      applyVerifiedPaymentToCustomer(state, customer, payment);
    }
    state.payments.unshift(payment);
    return { payment, customer };
  });
  if (!result) return res.status(404).json({ error: "Customer not found" });
  res.status(201).json(result);
});

app.patch("/api/payments/:id", requireStaff, async (req, res) => {
  const { id } = req.params;
  const b = req.body || {};
  const action = String(b.action || "").toLowerCase(); // confirm | reject | pending
  const reason = String(b.reason || "TrxID mismatch / payment not received").trim();
  const verifiedBy = `${req.authUser.name} (${req.authUser.role})`;

  if (!["confirm", "verify", "reject", "pending"].includes(action)) {
    return res.status(400).json({ error: "Invalid action. Use confirm, reject, or pending." });
  }

  const result = await updateDb((state) => {
    const payment = state.payments.find((p) => p.id === id || p.receiptNo === id);
    if (!payment) return null;
    const customer = state.customers.find((c) => c.id === payment.customerId || c.code === payment.customerCode);
    if (!customer) return null;

    const prevStatus = payment.status || "Verified";
    const now = new Date().toISOString();

    if (action === "confirm" || action === "verify") {
      if (prevStatus !== "Verified") {
        payment.status = "Verified";
        payment.verifiedBy = verifiedBy;
        payment.verifiedAt = now;
        payment.rejectionReason = "";
        applyVerifiedPaymentToCustomer(state, customer, payment);
      }
    } else if (action === "reject") {
      if (prevStatus === "Verified") {
        reverseVerifiedPaymentFromCustomer(customer, payment);
      }
      payment.status = "Rejected";
      payment.verifiedBy = verifiedBy;
      payment.verifiedAt = now;
      payment.rejectionReason = reason;
    } else if (action === "pending") {
      if (prevStatus === "Verified") {
        reverseVerifiedPaymentFromCustomer(customer, payment);
      }
      payment.status = "Pending";
      payment.verifiedBy = "";
      payment.verifiedAt = "";
      payment.rejectionReason = "";
    }

    return { payment, customer };
  });

  if (!result) return res.status(404).json({ error: "Payment or customer not found" });
  res.json(result);
});

app.get("/api/requests", requireStaff, async (_req, res) => {
  const state = await ensureDb();
  res.json({ requests: [...state.requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) });
});

app.post("/api/requests", async (req, res) => {
  const b = req.body || {};
  if (!b.fullName || !b.phone || !b.address) return res.status(400).json({ error: "Name, phone, and address required" });
  const requestRecord = await updateDb((state) => {
    const pkg = state.packages.find((p) => p.id === b.packageId) || state.packages[1] || state.packages[0];
    const entry = {
      id: `req-${Date.now()}`,
      trackingCode: `REQ-2027-${String(state.requests.length + 1).padStart(3, "0")}`,
      fullName: String(b.fullName).trim(),
      phone: String(b.phone).trim(),
      email: String(b.email || "").trim(),
      customerType: b.customerType === "Corporate" ? "Corporate" : "Home",
      packageId: pkg.id,
      packageName: pkg.name,
      monthlyFee: pkg.monthlyPrice,
      cableType: b.cableType === "Cat 6" || b.cableType === "Cat 5" ? b.cableType : "Fiber Optic",
      zone: String(b.zone || state.zones[0]?.name || "Sector 7 Main Road"),
      buildingName: String(b.buildingName || "").trim(),
      address: String(b.address).trim(),
      preferredSlot: String(b.preferredSlot || "Morning (10 AM – 1 PM)"),
      note: String(b.note || "").trim(),
      status: "Pending",
      createdAt: new Date().toISOString(),
    };
    state.requests.unshift(entry);
    return entry;
  });
  res.status(201).json({ request: requestRecord });
});

app.patch("/api/requests/:id", requireStaff, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  const result = await updateDb((state) => {
    const r = state.requests.find((x) => x.id === id);
    if (!r) return null;
    if (status === "Approved" && r.status !== "Approved") {
      const cid = state.customers.reduce((m, c) => Math.max(m, c.cid), 100) + 1;
      const code = `${state.settings.customerCodePrefix || "UP"}${cid}`;
      const today = new Date().toISOString().slice(0, 10);
      const username = `${r.fullName.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 8) || "client"}${cid}`;
      const customer = {
        id: `cust-${cid}`,
        cid,
        code,
        username,
        fullName: r.fullName,
        phone: r.phone,
        email: r.email || `${username}@example.com`,
        address: r.address,
        buildingName: r.buildingName || "Residence",
        zone: r.zone,
        boxName: "TJ-NEW",
        packageId: r.packageId,
        packageName: r.packageName,
        monthlyFee: r.monthlyFee,
        customerType: r.customerType,
        cableType: r.cableType,
        status: "Active",
        isOnline: true,
        isFreeClient: false,
        hasStaticIp: false,
        staticIp: "",
        hasRemoteAccess: false,
        assignedIp: `10.10.5.${cid % 250}`,
        macAddress: `A4:2B:8C:55:${String(cid % 99).padStart(2, "0")}:0A`,
        billingCycle: Math.min(28, new Date().getDate()),
        joiningDate: today,
        expiryDate: addDaysIso(today, 30),
        extendedDays: 0,
        dueAmount: r.monthlyFee,
        advanceAmount: 0,
        permanentDiscount: 0,
        downloadGb: 0.2,
        uploadGb: 0.05,
        onlineFor: "0h:05m",
        lastLinkUp: new Date().toISOString(),
        lastSyncAt: new Date().toISOString(),
        technicianName: "Rafiq Hasan",
        remarks: `Converted from website request ${r.trackingCode}`,
      };
      state.customers.unshift(customer);
      r.status = "Approved";
      r.createdCustomerCode = code;
      return { request: r, createdCustomer: customer };
    }
    if (["Scheduled", "Rejected", "Pending"].includes(status)) r.status = status;
    return { request: r, createdCustomer: null };
  });
  if (!result) return res.status(404).json({ error: "Request not found" });
  res.json(result);
});

app.get("/api/tickets", async (req, res) => {
  const q = String(req.query.q || "").trim().toLowerCase();
  const state = await ensureDb();
  let list = [...state.tickets].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  if (q) {
    list = list.filter(
      (t) => t.ticketCode.toLowerCase().includes(q) || t.customerCode.toLowerCase().includes(q)
    );
  }
  res.json({ tickets: list });
});

app.post("/api/tickets", async (req, res) => {
  const b = req.body || {};
  const subject = String(b.subject || b.issueCode || "").trim();
  if (!subject) return res.status(400).json({ error: "Subject is required" });
  const ticket = await updateDb((state) => {
    const code = String(b.customerCode || "GUEST").trim().toUpperCase();
    const matched = state.customers.find((c) => c.code.toUpperCase() === code);
    const now = new Date().toISOString();
    const item = {
      id: `tkt-${Date.now()}`,
      ticketCode: `TKT-2027-0${100 + state.tickets.length + 1}`,
      customerCode: matched?.code || code,
      customerName: String(b.customerName || matched?.fullName || "Customer").trim(),
      phone: String(b.phone || matched?.phone || "01700-000000").trim(),
      category: ["Connection", "Info"].includes(b.category) ? b.category : "Problem",
      issueCode: String(b.issueCode || "Internet Speed").trim(),
      priority: ["Low", "High", "Urgent"].includes(b.priority) ? b.priority : "Normal",
      subject,
      description: String(b.description || subject).trim(),
      status: "Open",
      assignedTo: "Unassigned",
      resolutionNote: "",
      createdAt: now,
      updatedAt: now,
    };
    state.tickets.unshift(item);
    return item;
  });
  res.status(201).json({ ticket });
});

app.patch("/api/tickets/:id", requireStaff, async (req, res) => {
  const { id } = req.params;
  const b = req.body || {};
  const updated = await updateDb((state) => {
    const t = state.tickets.find((x) => x.id === id || x.ticketCode === id);
    if (!t) return null;
    if (b.status) t.status = b.status;
    if (b.assignedTo !== undefined) t.assignedTo = String(b.assignedTo);
    if (b.resolutionNote !== undefined) t.resolutionNote = String(b.resolutionNote);
    t.updatedAt = new Date().toISOString();
    return t;
  });
  if (!updated) return res.status(404).json({ error: "Ticket not found" });
  res.json({ ticket: updated });
});

app.get("/api/sms", requireStaff, async (_req, res) => {
  const state = await ensureDb();
  res.json({ smsBalance: state.settings.smsBalance, smsLogs: state.smsLogs });
});

app.post("/api/sms", requireAdmin, async (req, res) => {
  const b = req.body || {};
  const message = String(b.message || "").trim();
  if (!message) return res.status(400).json({ error: "Message required" });
  const result = await updateDb((state) => {
    let targets =
      b.mode === "bulk-expired"
        ? state.customers.filter((c) => c.status === "Expired")
        : state.customers.filter((c) => c.dueAmount > 0 && c.status !== "Left");
    for (const t of targets) {
      state.smsLogs.unshift({
        id: `sms-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
        recipientCode: t.code,
        phone: t.phone,
        message: message.replace("{name}", t.fullName).replace("{code}", t.code).replace("{due}", String(t.dueAmount)),
        smsType: b.smsType || "Expiry Reminder",
        cost: 0.45,
        status: "Delivered",
        createdAt: new Date().toISOString(),
      });
    }
    state.settings.smsBalance = Math.max(0, Number((state.settings.smsBalance - targets.length * 0.45).toFixed(2)));
    return { sentCount: targets.length, smsBalance: state.settings.smsBalance };
  });
  res.status(201).json(result);
});

app.get("/api/settings", async (_req, res) => {
  const state = await ensureDb();
  res.json({ settings: state.settings, zones: state.zones });
});

app.patch("/api/settings", requireAdmin, async (req, res) => {
  const b = req.body || {};
  const result = await updateDb((state) => {
    if (b.settings) state.settings = { ...state.settings, ...b.settings };
    if (b.addZone) {
      state.zones.push({
        id: `z-${Date.now()}`,
        name: String(b.addZone.name || "New Zone").trim(),
        nameBn: String(b.addZone.nameBn || b.addZone.name || "নতুন এলাকা").trim(),
        popName: state.settings.popName,
        availability: b.addZone.availability || "Live Fiber",
        fiberReady: b.addZone.availability !== "Coming Soon",
        installTime: "24 Hours",
        activeClients: 0,
        landmarks: String(b.addZone.landmarks || "").trim(),
      });
    }
    if (b.removeZoneId) state.zones = state.zones.filter((z) => z.id !== b.removeZoneId);
    if (b.toggleGatewayId) {
      state.settings.gateways = state.settings.gateways.map((g) =>
        g.id === b.toggleGatewayId ? { ...g, enabled: !g.enabled } : g
      );
    }
    return { settings: state.settings, zones: state.zones };
  });
  res.json(result);
});

// Serve static assets only when running standalone locally
if (!IS_VERCEL) {
  app.get("/Upright-Link.apk", (_req, res) => {
    res.setHeader("Content-Type", "application/vnd.android.package-archive");
    res.setHeader("Content-Disposition", 'attachment; filename="Upright-Link.apk"');
    res.sendFile(path.join(DIST_DIR, "Upright-Link.apk"));
  });
  app.use(express.static(DIST_DIR));
  app.get("*", (_req, res) => {
    res.sendFile(path.join(DIST_DIR, "index.html"));
  });
}

export { ensureDb };
export default app;
