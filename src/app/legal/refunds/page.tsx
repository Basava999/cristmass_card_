import Link from "next/link";

export default function RefundsPage() {
  return (
    <div className="min-h-screen bg-[#060914] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-white/15 bg-white/[0.04] p-6 sm:p-8">
        <Link href="/" className="text-xs text-amber-300 hover:underline">
          ← Back to SantaLive
        </Link>

        <div className="rounded-2xl border border-amber-300/40 bg-amber-300/15 p-4 text-xs text-amber-100">
          <strong>TEMPLATE FOR FOUNDER &amp; LEGAL COUNSEL REVIEW BEFORE COMMERCIAL LAUNCH.</strong> Align refund SLA days and RBI/Razorpay dispute timelines with your merchant onboarding policy.
        </div>

        <h1 className="font-serif text-3xl font-bold">Refund &amp; Cancellation Policy</h1>

        <section className="space-y-3 text-sm leading-relaxed text-white/80">
          <h2 className="font-serif text-xl font-bold text-white">1. Digital Greeting Card Plans</h2>
          <p>
            Because creators can design and preview 100% of a 3D card free before publishing, paid plan upgrades (Basic ₹49, Premium ₹149, Business ₹499, and Bulk Packs) are generally non-refundable once the share link is generated, except for duplicate charges or verified technical failures prevented by support within 48 hours.
          </p>

          <h2 className="font-serif text-xl font-bold text-white">2. Duplicate UPI / Razorpay Payments</h2>
          <p>
            If a UPI debit occurs without card activation, automated Razorpay reconciliation refunds the amount back to the original payment source within 5–7 business days.
          </p>

          <h2 className="font-serif text-xl font-bold text-white">3. Third-Party Partner Vouchers (When Enabled)</h2>
          <p>
            Once redeemed by a recipient, third-party brand vouchers are subject strictly to the issuing brand&apos;s expiry and cancellation rules. Unissued failed voucher API calls are refunded automatically.
          </p>
        </section>
      </div>
    </div>
  );
}
