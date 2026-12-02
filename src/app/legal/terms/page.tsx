import Link from "next/link";

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#060914] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-white/15 bg-white/[0.04] p-6 sm:p-8">
        <Link href="/" className="text-xs text-amber-300 hover:underline">
          ← Back to SantaLive
        </Link>

        <div className="rounded-2xl border border-amber-300/40 bg-amber-300/15 p-4 text-xs text-amber-100">
          <strong>TEMPLATE FOR FOUNDER &amp; LEGAL COUNSEL REVIEW BEFORE COMMERCIAL LAUNCH.</strong> Confirm governing law jurisdiction (e.g., Bengaluru / Mumbai courts, India) and corporate entity details with counsel.
        </div>

        <h1 className="font-serif text-3xl font-bold">Terms of Service</h1>

        <section className="space-y-3 text-sm leading-relaxed text-white/80">
          <h2 className="font-serif text-xl font-bold text-white">1. Acceptable Use &amp; Content Moderation</h2>
          <p>
            Creators must own or hold rights to uploaded photos, voice recordings, and brand logos. Abusive, unlawful, defamatory, or phishing links are prohibited. Cards receiving verified abuse reports (<code>POST /api/cards/[slug]/report</code>) may be automatically suspended.
          </p>

          <h2 className="font-serif text-xl font-bold text-white">2. Gift Box &amp; Partner Vouchers</h2>
          <p>
            SantaLive never holds customer stored value or wallet balances. Phase 2 UPI Gift Box generates a standard <code>upi://pay</code> intent directly to the recipient&apos;s own UPI ID or opens their external wishlist URL. Partner vouchers (Phase 1) remain disabled behind a feature flag until licensed issuer agreements (Xoxoday/Plum/Pine Labs) are executed.
          </p>

          <h2 className="font-serif text-xl font-bold text-white">3. Service Availability</h2>
          <p>
            3D WebGL experiences automatically adapt across desktop and mobile devices and fall back to a 2D interactive parallax card on unsupported GPUs so shared links remain accessible.
          </p>
        </section>
      </div>
    </div>
  );
}
