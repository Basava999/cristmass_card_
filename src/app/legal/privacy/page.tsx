import Link from "next/link";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#060914] px-4 py-10 text-white sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6 rounded-3xl border border-white/15 bg-white/[0.04] p-6 sm:p-8">
        <Link href="/" className="text-xs text-amber-300 hover:underline">
          ← Back to SantaLive
        </Link>

        <div className="rounded-2xl border border-amber-300/40 bg-amber-300/15 p-4 text-xs text-amber-100">
          <strong>IMPORTANT: TEMPLATE FOR FOUNDER &amp; LEGAL COUNSEL REVIEW BEFORE COMMERCIAL LAUNCH.</strong> Adapt entity name, Grievance Officer contact details, and Supabase/R2 sub-processor regions prior to taking live customer payments.
        </div>

        <h1 className="font-serif text-3xl font-bold">Privacy Notice (India DPDP Act 2023 &amp; GDPR)</h1>
        <p className="text-xs text-white/60">Effective Draft · Last updated: December 2026</p>

        <section className="space-y-3 text-sm leading-relaxed text-white/80">
          <h2 className="font-serif text-xl font-bold text-white">1. Data We Collect &amp; Purpose Limitation</h2>
          <p>
            <strong>Creators:</strong> Email address, display name, card content (greeting message, optional event location, optional voice note &amp; photos), and Razorpay payment reference IDs (never raw UPI PINs or full card numbers).
          </p>
          <p>
            <strong>Recipients (Anonymous by Default):</strong> Recipients open <code>/c/[slug]</code> without creating an account. If a recipient submits an optional RSVP or Reply Wish, only the submitted guest name, attendance status, and message are stored for the card creator.
          </p>

          <h2 className="font-serif text-xl font-bold text-white">2. Retention &amp; Automatic Expiry</h2>
          <p>
            Published cards and uploaded media expire automatically based on the selected plan window (7 days Free, 30 days Basic, 90 days Premium, 180 days Business) via the scheduled cleanup job (<code>/api/cron/cleanup</code>).
          </p>

          <h2 className="font-serif text-xl font-bold text-white">3. Your Rights (DPDP Act 2023 &amp; GDPR)</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>Right to access, correct, or request erasure of uploaded card media and personal details.</li>
            <li>Right to withdraw consent and nominate a Grievance Officer point of contact (add your registered email and response SLA here).</li>
            <li>No third-party ad tracking cookies; analytics events log aggregate quality tier and in-app browser family only.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
