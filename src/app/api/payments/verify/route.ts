import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbStore } from "@/lib/db/store";

const VerifySchema = z.object({
  razorpayOrderId: z.string().min(4),
  razorpayPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
  sandboxApprove: z.boolean().optional(),
  useReferralCredit: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = VerifySchema.parse(body);

    const existing = dbStore.getOrderByRazorpayOrderId(parsed.razorpayOrderId);
    if (!existing) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const isSandboxOrder = parsed.razorpayOrderId.startsWith("order_sandbox_");
    const secret = process.env.RAZORPAY_KEY_SECRET || "";

    if (!isSandboxOrder && secret) {
      if (!parsed.razorpayPaymentId || !parsed.razorpaySignature) {
        return NextResponse.json({ error: "Missing Razorpay signature fields." }, { status: 400 });
      }
      const expected = crypto
        .createHmac("sha256", secret)
        .update(`${parsed.razorpayOrderId}|${parsed.razorpayPaymentId}`)
        .digest("hex");

      const a = Buffer.from(expected, "utf8");
      const b = Buffer.from(parsed.razorpaySignature, "utf8");
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return NextResponse.json({ error: "Payment signature mismatch." }, { status: 400 });
      }
    } else if (existing.amountInr > 0 && !parsed.sandboxApprove) {
      return NextResponse.json({ error: "UPI sandbox payment was not confirmed." }, { status: 400 });
    }

    const paymentId =
      parsed.razorpayPaymentId || `pay_upi_sandbox_${crypto.randomBytes(5).toString("hex")}`;

    const paid = dbStore.markOrderPaid(parsed.razorpayOrderId, paymentId);
    if (parsed.useReferralCredit && paid) {
      dbStore.consumeReferralCredit(paid.userId);
    }

    return NextResponse.json({
      verified: true,
      order: paid,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Invalid payment verification request." }, { status: 400 });
  }
}
