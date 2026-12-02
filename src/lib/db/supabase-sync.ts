import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AbuseReportRecord,
  AnalyticsEventRecord,
  CardContent,
  CardRecord,
  CouponRecord,
  OrderRecord,
  PlanId,
  ReplyRecord,
  RsvpRecord,
  ThemeId,
  UserRecord,
} from "../types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Converts local short IDs (e.g. "user-demo-creator", "card-abc12345") into
 * deterministic Postgres-valid UUIDs so Supabase upserts never fail UUID type checks.
 */
export function toDeterministicUuid(rawId: string): string {
  if (UUID_RE.test(rawId)) return rawId;
  const h = crypto.createHash("sha256").update(`santalive:${rawId}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function syncUserToSupabase(u: UserRecord) {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    await sb.from("users").upsert(
      {
        id: toDeterministicUuid(u.id),
        email: u.email,
        name: u.name,
        referral_code: u.referralCode,
        referred_by: u.referredBy || null,
        referral_credits: u.referralCredits,
        created_at: u.createdAt,
      },
      { onConflict: "email" }
    );
  } catch (err) {
    console.error("[Supabase Sync] user:", err);
  }
}

export async function syncCardToSupabase(c: CardRecord) {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    await sb.from("cards").upsert(
      {
        id: toDeterministicUuid(c.id),
        owner_id: c.ownerId ? toDeterministicUuid(c.ownerId) : null,
        slug: c.slug,
        occasion: c.content.occasion,
        theme: c.theme,
        plan: c.plan,
        status: c.status,
        password_hash: c.passwordHash || null,
        content_json: c.content,
        expires_at: c.expiresAt,
        views_count: c.viewsCount,
        created_at: c.createdAt,
        updated_at: c.updatedAt,
      },
      { onConflict: "slug" }
    );
  } catch (err) {
    console.error("[Supabase Sync] card:", err);
  }
}

export async function fetchSupabaseCardBySlug(slug: string): Promise<CardRecord | null> {
  const sb = getSupabaseAdmin();
  if (!sb) return null;
  try {
    const { data, error } = await sb.from("cards").select("*").eq("slug", slug).maybeSingle();
    if (error || !data) return null;
    return {
      id: String(data.id),
      ownerId: String(data.owner_id || "user-demo-creator"),
      slug: String(data.slug),
      theme: String(data.theme) as ThemeId,
      plan: String(data.plan) as PlanId,
      status: data.status as CardRecord["status"],
      passwordHash: data.password_hash ? String(data.password_hash) : null,
      content: data.content_json as CardContent,
      expiresAt: String(data.expires_at),
      viewsCount: Number(data.views_count || 0),
      createdAt: String(data.created_at),
      updatedAt: String(data.updated_at),
    };
  } catch (err) {
    console.error("[Supabase Fetch] card:", err);
    return null;
  }
}

export async function syncRsvpToSupabase(r: RsvpRecord) {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    await sb.from("rsvps").insert({
      id: toDeterministicUuid(r.id),
      card_id: toDeterministicUuid(r.cardId),
      guest_name: r.guestName,
      status: r.status,
      attendee_count: r.attendeeCount,
      note: r.note,
      created_at: r.createdAt,
    });
  } catch (err) {
    console.error("[Supabase Sync] rsvp:", err);
  }
}

export async function syncReplyToSupabase(rep: ReplyRecord) {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    await sb.from("replies").insert({
      id: toDeterministicUuid(rep.id),
      card_id: toDeterministicUuid(rep.cardId),
      guest_name: rep.guestName,
      message: rep.message,
      created_at: rep.createdAt,
    });
  } catch (err) {
    console.error("[Supabase Sync] reply:", err);
  }
}

export async function syncOrderToSupabase(o: OrderRecord) {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    await sb.from("orders").upsert(
      {
        id: toDeterministicUuid(o.id),
        user_id: o.userId ? toDeterministicUuid(o.userId) : null,
        card_id: o.cardId ? toDeterministicUuid(o.cardId) : null,
        plan: o.plan,
        amount_inr: o.amountInr,
        discount_inr: o.discountInr,
        coupon_code: o.couponCode || null,
        razorpay_order_id: o.razorpayOrderId,
        razorpay_payment_id: o.razorpayPaymentId || null,
        status: o.status,
        created_at: o.createdAt,
      },
      { onConflict: "razorpay_order_id" }
    );
  } catch (err) {
    console.error("[Supabase Sync] order:", err);
  }
}

export async function syncCouponToSupabase(c: CouponRecord) {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    await sb.from("coupons").upsert(
      {
        code: c.code,
        discount_percent: c.discountPercent,
        active: c.active,
        max_uses: c.maxUses,
        uses: c.uses,
      },
      { onConflict: "code" }
    );
  } catch (err) {
    console.error("[Supabase Sync] coupon:", err);
  }
}

export async function syncAnalyticsToSupabase(ev: AnalyticsEventRecord) {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    await sb.from("analytics_events").insert({
      id: toDeterministicUuid(ev.id),
      card_id: ev.cardId ? toDeterministicUuid(ev.cardId) : null,
      slug: ev.slug,
      event_type: ev.eventType,
      quality_tier: ev.qualityTier || null,
      in_app_browser: ev.inAppBrowser || null,
      created_at: ev.createdAt,
    });
  } catch (err) {
    console.error("[Supabase Sync] analytics:", err);
  }
}

export async function syncReportToSupabase(rep: AbuseReportRecord) {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  try {
    await sb.from("abuse_reports").insert({
      id: toDeterministicUuid(rep.id),
      card_id: toDeterministicUuid(rep.cardId),
      reason: rep.reason,
      created_at: rep.createdAt,
    });
  } catch (err) {
    console.error("[Supabase Sync] report:", err);
  }
}
