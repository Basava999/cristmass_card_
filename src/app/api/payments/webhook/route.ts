import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { dbStore } from "@/lib/db/store";

export async function POST(req: NextRequest) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "";
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "RAZORPAY_WEBHOOK_SECRET is not configured on this environment." },
      { status: 400 }
    );
  }

  const signature = req.headers.get("x-razorpay-signature") || "";
  const rawBody = await req.text();

  const expected = crypto.createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  const actualBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");

  if (!signature || actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
    return NextResponse.json({ error: "Invalid Razorpay webhook signature." }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string } };
        refund?: { entity?: { payment_id?: string; order_id?: string } };
      };
    };

    const event = payload.event || "";
    const paymentEntity = payload.payload?.payment?.entity;
    const refundEntity = payload.payload?.refund?.entity;

    if ((event === "payment.captured" || event === "order.paid") && paymentEntity?.order_id && paymentEntity.id) {
      dbStore.markOrderPaid(paymentEntity.order_id, paymentEntity.id);
    } else if (event === "refund.processed" && (refundEntity?.order_id || paymentEntity?.order_id)) {
      const orderId = refundEntity?.order_id || paymentEntity?.order_id;
      if (orderId) dbStore.markOrderRefunded(orderId);
    }

    return NextResponse.json({ received: true, event });
  } catch (err) {
    console.error("[Razorpay Webhook] Parse error:", err);
    return NextResponse.json({ error: "Malformed webhook payload." }, { status: 400 });
  }
}
