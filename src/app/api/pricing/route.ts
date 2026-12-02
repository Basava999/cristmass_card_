import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbStore } from "@/lib/db/store";
import { BULK_PACKS } from "@/lib/plans";
import type { PlanId } from "@/lib/types";

const UpdatePricingSchema = z.object({
  planId: z.enum(["free", "basic", "premium", "business"]).optional(),
  planPatch: z
    .object({
      name: z.string().trim().min(2).max(40).optional(),
      priceInr: z.number().int().min(0).max(99999).optional(),
      durationDays: z.number().int().min(1).max(730).optional(),
      badge: z.string().trim().max(30).optional(),
      watermark: z.boolean().optional(),
      lite3DOnly: z.boolean().optional(),
      allowsVoiceAndMusic: z.boolean().optional(),
      allowsRsvp: z.boolean().optional(),
      allowsCustomBranding: z.boolean().optional(),
      maxMedia: z.number().int().min(1).max(10).optional(),
    })
    .optional(),
  coupon: z
    .object({
      code: z.string().trim().min(3).max(20),
      discountPercent: z.number().int().min(1).max(100),
      active: z.boolean(),
      maxUses: z.number().int().min(1).max(100000),
      uses: z.number().int().min(0).default(0),
    })
    .optional(),
});

export async function GET() {
  return NextResponse.json({
    plans: dbStore.listPlans(),
    coupons: dbStore.listCoupons(),
    bulkPacks: BULK_PACKS,
  });
}

export async function PATCH(req: NextRequest) {
  const adminSecret = process.env.ADMIN_SECRET;
  if (adminSecret) {
    const provided = req.headers.get("x-admin-secret");
    if (provided !== adminSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const raw = await req.json();
    const parsed = UpdatePricingSchema.parse(raw);

    let plans = dbStore.listPlans();
    let coupons = dbStore.listCoupons();

    if (parsed.planId && parsed.planPatch) {
      plans = dbStore.updatePlan(parsed.planId as PlanId, parsed.planPatch);
    }
    if (parsed.coupon) {
      coupons = dbStore.upsertCoupon(parsed.coupon);
    }

    return NextResponse.json({ plans, coupons });
  } catch {
    return NextResponse.json({ error: "Invalid pricing update payload" }, { status: 400 });
  }
}
