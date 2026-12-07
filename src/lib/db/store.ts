import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DEFAULT_PLANS } from "../plans";
import { createSampleCards } from "../sample-cards";
import {
  getSupabaseAdmin,
  syncAnalyticsToSupabase,
  syncCardToSupabase,
  syncCouponToSupabase,
  syncOrderToSupabase,
  syncReplyToSupabase,
  syncReportToSupabase,
  syncRsvpToSupabase,
  syncUserToSupabase,
} from "./supabase-sync";
import type {
  AbuseReportRecord,
  AnalyticsEventRecord,
  CardRecord,
  CouponRecord,
  OrderRecord,
  PlanConfig,
  PlanId,
  ReplyRecord,
  RsvpRecord,
  UserRecord,
} from "../types";

export interface LocalDbShape {
  users: UserRecord[];
  cards: CardRecord[];
  rsvps: RsvpRecord[];
  replies: ReplyRecord[];
  orders: OrderRecord[];
  coupons: CouponRecord[];
  plans: Record<PlanId, PlanConfig>;
  analytics: AnalyticsEventRecord[];
  reports: AbuseReportRecord[];
}

const DB_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), "santalive-data")
  : path.join(process.cwd(), ".data");
const DB_FILE = path.join(DB_DIR, "santalive-db.json");
let memoryDb: LocalDbShape | null = null;

function seedDb(): LocalDbShape {
  const now = new Date().toISOString();
  const sampleCards = createSampleCards();
  return {
    users: [
      {
        id: "user-demo-creator",
        email: "creator@santalive.app",
        name: "Aarav (Demo Creator)",
        referralCode: "AARAV25",
        referralCredits: 2,
        createdAt: now,
      },
    ],
    cards: sampleCards,
    rsvps: [
      {
        id: "rsvp-1",
        cardId: sampleCards[0].id,
        guestName: "Rhea Kapoor",
        status: "yes",
        attendeeCount: 2,
        note: "Bringing homemade gingerbread!",
        createdAt: now,
      },
      {
        id: "rsvp-2",
        cardId: sampleCards[0].id,
        guestName: "Kabir Menon",
        status: "maybe",
        attendeeCount: 1,
        note: "Landing at 7:30 PM, will try to make it!",
        createdAt: now,
      },
    ],
    replies: [
      {
        id: "rep-1",
        cardId: sampleCards[0].id,
        guestName: "Priya",
        message: "This 3D snowy village card is magical! See you on the 24th!",
        createdAt: now,
      },
    ],
    orders: [],
    coupons: [
      { code: "SANTA50", discountPercent: 50, active: true, maxUses: 500, uses: 12 },
      { code: "FESTIVE20", discountPercent: 20, active: true, maxUses: 1000, uses: 41 },
      { code: "FIRSTFREE", discountPercent: 100, active: true, maxUses: 100, uses: 5 },
    ],
    plans: structuredClone(DEFAULT_PLANS),
    analytics: [],
    reports: [],
  };
}

function readLocalDb(): LocalDbShape {
  try {
    fs.mkdirSync(DB_DIR, { recursive: true });
    if (!fs.existsSync(DB_FILE)) {
      const initial = memoryDb ?? seedDb();
      memoryDb = initial;
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<LocalDbShape>;
    const seeded = seedDb();
    const mergedPlans = (["free", "basic", "premium", "business"] as const).reduce(
      (acc, pid) => {
        const stored = parsed.plans?.[pid];
        const def = seeded.plans[pid];
        acc[pid] = stored
          ? {
              ...def,
              ...stored,
              name: def.name,
              badge: def.badge,
              features: def.features,
            }
          : def;
        return acc;
      },
      {} as Record<PlanId, PlanConfig>
    );

    const hydrated: LocalDbShape = {
      users: parsed.users ?? seeded.users,
      cards: parsed.cards ?? seeded.cards,
      rsvps: parsed.rsvps ?? seeded.rsvps,
      replies: parsed.replies ?? seeded.replies,
      orders: parsed.orders ?? [],
      coupons: parsed.coupons ?? seeded.coupons,
      plans: mergedPlans,
      analytics: parsed.analytics ?? [],
      reports: parsed.reports ?? [],
    };
    memoryDb = hydrated;
    return hydrated;
  } catch {
    if (!memoryDb) memoryDb = seedDb();
    return memoryDb;
  }
}

function writeLocalDb(db: LocalDbShape) {
  memoryDb = db;
  try {
    fs.mkdirSync(DB_DIR, { recursive: true });
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
  } catch {
    // Vercel read-only / ephemeral fallback stays safe in memoryDb
  }
}

export { getSupabaseAdmin };

export function generateShortSlug(): string {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  let out = "";
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) out += chars[bytes[i] % chars.length];
  return out;
}

export const dbStore = {
  getOrCreateUser(email: string, name?: string, referredByCode?: string): UserRecord {
    const db = readLocalDb();
    const cleanEmail = email.trim().toLowerCase();
    let user = db.users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!user) {
      const code =
        (cleanEmail.split("@")[0].replace(/[^a-z0-9]/gi, "").slice(0, 5).toUpperCase() || "SANTA") +
        crypto.randomInt(10, 99);
      user = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        email: cleanEmail,
        name: name?.trim() || cleanEmail.split("@")[0],
        referralCode: code,
        referredBy: referredByCode?.trim().toUpperCase() || undefined,
        referralCredits: referredByCode ? 1 : 0, // Give 1 card, get 1 card
        createdAt: new Date().toISOString(),
      };
      if (referredByCode) {
        const refOwner = db.users.find((u) => u.referralCode === referredByCode.trim().toUpperCase());
        if (refOwner && refOwner.email !== cleanEmail) {
          refOwner.referralCredits += 1;
        }
      }
      db.users.push(user);
      writeLocalDb(db);
      void syncUserToSupabase(user);
    }
    return user;
  },

  getUserById(userId: string): UserRecord | null {
    return readLocalDb().users.find((u) => u.id === userId) || null;
  },

  consumeReferralCredit(userId: string): boolean {
    const db = readLocalDb();
    const u = db.users.find((x) => x.id === userId);
    if (!u || u.referralCredits <= 0) return false;
    u.referralCredits -= 1;
    writeLocalDb(db);
    return true;
  },

  listPlans(): Record<PlanId, PlanConfig> {
    return readLocalDb().plans;
  },

  updatePlan(planId: PlanId, patch: Partial<PlanConfig>): Record<PlanId, PlanConfig> {
    const db = readLocalDb();
    db.plans[planId] = { ...db.plans[planId], ...patch, id: planId };
    writeLocalDb(db);
    return db.plans;
  },

  listCoupons(): CouponRecord[] {
    return readLocalDb().coupons;
  },

  upsertCoupon(c: CouponRecord): CouponRecord[] {
    const db = readLocalDb();
    const code = c.code.trim().toUpperCase();
    const idx = db.coupons.findIndex((x) => x.code === code);
    const next: CouponRecord = { ...c, code };
    if (idx >= 0) db.coupons[idx] = next;
    else db.coupons.push(next);
    writeLocalDb(db);
    void syncCouponToSupabase(next);
    return db.coupons;
  },

  applyCoupon(code: string | undefined, baseInr: number): { discountInr: number; coupon?: CouponRecord } {
    if (!code) return { discountInr: 0 };
    const clean = code.trim().toUpperCase();
    const db = readLocalDb();
    const c = db.coupons.find((x) => x.code === clean && x.active && x.uses < x.maxUses);
    if (!c) return { discountInr: 0 };
    const discountInr = Math.round((baseInr * c.discountPercent) / 100);
    return { discountInr, coupon: c };
  },

  createCard(input: Omit<CardRecord, "id" | "viewsCount" | "createdAt" | "updatedAt">): CardRecord {
    const db = readLocalDb();
    let slug = input.slug || generateShortSlug();
    while (db.cards.some((c) => c.slug === slug)) slug = generateShortSlug();
    const now = new Date().toISOString();
    const card: CardRecord = {
      ...input,
      slug,
      id: `card-${crypto.randomUUID().slice(0, 8)}`,
      viewsCount: 0,
      createdAt: now,
      updatedAt: now,
    };
    db.cards.unshift(card);
    writeLocalDb(db);
    void syncCardToSupabase(card);
    return card;
  },

  getCardBySlug(slug: string): CardRecord | null {
    const db = readLocalDb();
    return db.cards.find((c) => c.slug === slug) || null;
  },

  getCardById(id: string): CardRecord | null {
    const db = readLocalDb();
    return db.cards.find((c) => c.id === id) || null;
  },

  listCardsByOwner(ownerId: string): CardRecord[] {
    const db = readLocalDb();
    if (ownerId === "user-demo-creator") return db.cards;
    return db.cards.filter((c) => c.ownerId === ownerId);
  },

  updateCard(id: string, patch: Partial<CardRecord>): CardRecord | null {
    const db = readLocalDb();
    const idx = db.cards.findIndex((c) => c.id === id);
    if (idx < 0) return null;
    db.cards[idx] = { ...db.cards[idx], ...patch, updatedAt: new Date().toISOString() };
    writeLocalDb(db);
    void syncCardToSupabase(db.cards[idx]);
    return db.cards[idx];
  },

  incrementViews(slug: string) {
    const db = readLocalDb();
    const c = db.cards.find((x) => x.slug === slug);
    if (c) {
      c.viewsCount += 1;
      writeLocalDb(db);
    }
  },

  listRsvps(cardId: string): RsvpRecord[] {
    return readLocalDb().rsvps.filter((r) => r.cardId === cardId);
  },

  addRsvp(input: Omit<RsvpRecord, "id" | "createdAt">): RsvpRecord {
    const db = readLocalDb();
    const rec: RsvpRecord = {
      ...input,
      id: `rsvp-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    db.rsvps.unshift(rec);
    writeLocalDb(db);
    void syncRsvpToSupabase(rec);
    return rec;
  },

  listReplies(cardId: string): ReplyRecord[] {
    return readLocalDb().replies.filter((r) => r.cardId === cardId);
  },

  addReply(input: Omit<ReplyRecord, "id" | "createdAt">): ReplyRecord {
    const db = readLocalDb();
    const rec: ReplyRecord = {
      ...input,
      id: `rep-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    db.replies.unshift(rec);
    writeLocalDb(db);
    void syncReplyToSupabase(rec);
    return rec;
  },

  createOrder(input: Omit<OrderRecord, "id" | "createdAt">): OrderRecord {
    const db = readLocalDb();
    const ord: OrderRecord = {
      ...input,
      id: `ord-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    db.orders.unshift(ord);
    writeLocalDb(db);
    void syncOrderToSupabase(ord);
    return ord;
  },

  getOrderByRazorpayOrderId(razorpayOrderId: string): OrderRecord | null {
    return readLocalDb().orders.find((o) => o.razorpayOrderId === razorpayOrderId) || null;
  },

  getOrderById(id: string): OrderRecord | null {
    return readLocalDb().orders.find((o) => o.id === id) || null;
  },

  markOrderPaid(razorpayOrderId: string, razorpayPaymentId: string, cardId?: string): OrderRecord | null {
    const db = readLocalDb();
    const ord = db.orders.find((o) => o.razorpayOrderId === razorpayOrderId);
    if (!ord) return null;
    ord.status = "paid";
    ord.razorpayPaymentId = razorpayPaymentId;
    if (cardId) ord.cardId = cardId;
    if (ord.couponCode) {
      const cp = db.coupons.find((c) => c.code === ord.couponCode);
      if (cp) cp.uses += 1;
    }
    writeLocalDb(db);
    void syncOrderToSupabase(ord);
    return ord;
  },

  markOrderRefunded(razorpayOrderId: string): OrderRecord | null {
    const db = readLocalDb();
    const ord = db.orders.find((o) => o.razorpayOrderId === razorpayOrderId);
    if (!ord) return null;
    ord.status = "refunded";
    writeLocalDb(db);
    void syncOrderToSupabase(ord);
    return ord;
  },

  logAnalytics(ev: Omit<AnalyticsEventRecord, "id" | "createdAt">) {
    const db = readLocalDb();
    const event: AnalyticsEventRecord = {
      ...ev,
      id: `ev-${crypto.randomUUID().slice(0, 8)}`,
      createdAt: new Date().toISOString(),
    };
    db.analytics.unshift(event);
    if (db.analytics.length > 5000) db.analytics = db.analytics.slice(0, 5000);
    writeLocalDb(db);
    void syncAnalyticsToSupabase(event);
  },

  listAnalyticsForCard(cardId: string): AnalyticsEventRecord[] {
    return readLocalDb().analytics.filter((e) => e.cardId === cardId);
  },

  addReport(cardId: string, reason: string): AbuseReportRecord {
    const db = readLocalDb();
    const rep: AbuseReportRecord = {
      id: `ab-${crypto.randomUUID().slice(0, 8)}`,
      cardId,
      reason,
      createdAt: new Date().toISOString(),
    };
    db.reports.unshift(rep);
    // Auto-flag card after 3 distinct abuse reports
    const count = db.reports.filter((r) => r.cardId === cardId).length;
    const card = db.cards.find((c) => c.id === cardId);
    if (card && count >= 3) card.status = "reported";
    writeLocalDb(db);
    void syncReportToSupabase(rep);
    return rep;
  },

  cleanupExpired(): number {
    const db = readLocalDb();
    const now = Date.now();
    let count = 0;
    for (const c of db.cards) {
      if (c.status === "published" && new Date(c.expiresAt).getTime() <= now) {
        c.status = "expired";
        count++;
      }
    }
    if (count > 0) writeLocalDb(db);
    return count;
  },
};
