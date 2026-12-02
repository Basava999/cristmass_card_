import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbStore } from "@/lib/db/store";
import { BULK_PACKS } from "@/lib/plans";
import type { PlanId } from "@/lib/types";

const CreateOrderSchema = z.object({
  email: z.string().trim().email().max(120).optional(),
  name: z.string().trim().max(60).optional(),
  referredByCode: z.string().trim().max(24).optional(),
  plan: z.enum(["free", "basic", "premium", "business"]),
  couponCode: z.string().trim().max(24).optional(),
  bulkPackId: z.string().trim().max(32).optional(),
  useReferralCredit: z.boolean().default(false),
});

export async function POST(req: NextRequest) {
  try {
    const raw = await req.json();
    const parsed = CreateOrderSchema.parse(raw);

    const cookieStore = await cookies();
    const cookieUid = cookieStore.get("santalive_uid")?.value;

    const user = parsed.email
      ? dbStore.getOrCreateUser(parsed.email, parsed.name, parsed.referredByCode)
      : (cookieUid && dbStore.getUserById(cookieUid)) || dbStore.getOrCreateUser("creator@santalive.app");

    const plans = dbStore.listPlans();
    const planCfg = plans[parsed.plan as PlanId] || plans.free;
    const bulkPack = parsed.bulkPackId ? BULK_PACKS.find((p) => p.id === parsed.bulkPackId) : undefined;
    const baseInr = bulkPack ? bulkPack.priceInr : planCfg.priceInr;

    const { discountInr: couponDiscountInr, coupon } = dbStore.applyCoupon(parsed.couponCode, baseInr);
    const afterCoupon = Math.max(0, baseInr - couponDiscountInr);

    const referralDiscountInr =
      parsed.useReferralCredit && user.referralCredits > 0 && afterCoupon > 0
        ? Math.min(afterCoupon, 149)
        : 0;

    const totalDiscountInr = couponDiscountInr + referralDiscountInr;
    const amountInr = Math.max(0, baseInr - totalDiscountInr);

    let razorpayOrderId = `order_sandbox_${crypto.randomBytes(6).toString("hex")}`;
    let mode: "razorpay" | "sandbox" = "sandbox";

    const keyId = process.env.RAZORPAY_KEY_ID || "";
    const keySecret = process.env.RAZORPAY_KEY_SECRET || "";

    if (amountInr > 0 && keyId && keySecret) {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${auth}`,
        },
        body: JSON.stringify({
          amount: amountInr * 100, // Razorpay expects paise
          currency: "INR",
          receipt: `sl_${Date.now()}`,
          notes: {
            plan: parsed.plan,
            userId: user.id,
            couponCode: coupon?.code || "",
          },
        }),
      });
      if (rzpRes.ok) {
        const rzpJson = (await rzpRes.json()) as { id?: string };
        if (rzpJson.id) {
          razorpayOrderId = rzpJson.id;
          mode = "razorpay";
        }
      }
    }

    const order = dbStore.createOrder({
      userId: user.id,
      plan: parsed.plan,
      amountInr,
      discountInr: totalDiscountInr,
      couponCode: coupon?.code,
      razorpayOrderId,
      status: amountInr === 0 ? "paid" : "created",
    });

    const res = NextResponse.json({
      order,
      user,
      keyId: keyId || "rzp_test_sandbox",
      mode,
      baseInr,
      couponDiscountInr,
      referralDiscountInr,
      amountInr,
      couponValid: Boolean(coupon),
      bulkPack: bulkPack || null,
    });

    res.cookies.set("santalive_uid", user.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Could not initialize checkout order." }, { status: 400 });
  }
}
