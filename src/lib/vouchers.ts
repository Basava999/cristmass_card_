import type { GiftRevealConfig } from "./types";

export const VOUCHER_PARTNER_ENABLED = process.env.NEXT_PUBLIC_ENABLE_VOUCHER_PARTNER === "true";

export function buildUpiDeepLink(gift: GiftRevealConfig): string | null {
  if (!gift.enabled || !gift.upiId) return null;
  const params = new URLSearchParams({
    pa: gift.upiId.trim(),
    pn: (gift.payeeName || "SantaLive Gift").trim(),
    cu: "INR",
    tn: "SantaLive Holiday Gift",
  });
  if (gift.amountInr && gift.amountInr > 0) {
    params.set("am", String(gift.amountInr));
  }
  return `upi://pay?${params.toString()}`;
}

export interface VoucherStatus {
  provider: string;
  active: boolean;
  brand?: string;
  code?: string;
  refundPolicyNote: string;
}

export function getPartnerVoucherStatus(gift: GiftRevealConfig): VoucherStatus {
  if (!VOUCHER_PARTNER_ENABLED) {
    return {
      provider: process.env.VOUCHER_PARTNER_PROVIDER || "xoxoday",
      active: false,
      refundPolicyNote:
        "Partner gift vouchers are feature-flagged until Xoxoday/Plum API credentials are live. Use UPI Gift Box or Wishlist links meanwhile.",
    };
  }
  return {
    provider: process.env.VOUCHER_PARTNER_PROVIDER || "xoxoday",
    active: true,
    brand: gift.voucherBrand || "Festive Partner Voucher",
    code: gift.voucherCode || "SL-DEMO-2026",
    refundPolicyNote: "Unused partner vouchers are refundable within 7 days prior to redemption and expire per issuer terms.",
  };
}
