import Link from "next/link";
import { BULK_PACKS } from "@/lib/plans";
import type { PlanConfig, PlanId } from "@/lib/types";

const ORDER: PlanId[] = ["free", "basic", "premium", "business"];

export default function PricingSection({ plans }: { plans: Record<PlanId, PlanConfig> }) {
  return (
    <section id="pricing" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-amber-300/85">
          Built for India · UPI, Cards &amp; Wallets
        </p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-4xl">Simple, Instant Pricing</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-white/65">
          Design &amp; preview completely free without logging in. Pay once via Razorpay UPI only when you are ready to publish.
        </p>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {ORDER.map((pid) => {
          const p = plans[pid];
          const isPremium = pid === "premium";
          const isVip = pid === "business";
          const isBasic = pid === "basic";
          return (
            <div
              key={pid}
              className={`relative flex flex-col justify-between rounded-3xl border p-6 transition ${
                isVip
                  ? "border-2 border-amber-300/80 bg-[radial-gradient(circle_at_top,rgba(251,191,36,0.22),rgba(34,11,20,0.92)_48%,rgba(8,6,14,0.98)_100%)] shadow-[0_0_64px_rgba(251,191,36,0.28)]"
                  : isPremium
                    ? "border-amber-300/60 bg-gradient-to-b from-amber-300/15 via-[#131024] to-[#090811] shadow-[0_0_50px_rgba(251,191,36,0.16)]"
                    : isBasic
                      ? "border-slate-300/30 bg-gradient-to-b from-slate-800/35 to-[#090b14]"
                      : "border-white/10 bg-white/[0.02]"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{p.name}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      isVip
                        ? "bg-gradient-to-r from-yellow-200 via-amber-300 to-yellow-400 text-slate-950 shadow"
                        : isPremium
                          ? "bg-amber-300 text-slate-950"
                          : "bg-white/10 text-amber-100"
                    }`}
                  >
                    {p.badge}
                  </span>
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className={`font-serif text-4xl font-bold ${isVip ? "text-amber-200" : "text-white"}`}>
                    {p.priceInr === 0 ? "Free" : `₹${p.priceInr}`}
                  </span>
                  <span className="text-xs text-white/55">/ {p.durationDays} days</span>
                </div>
                <ul className="mt-5 space-y-2.5 text-xs text-white/80">
                  {p.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className={`mt-0.5 ${isVip ? "text-yellow-300" : "text-amber-300"}`} aria-hidden>
                        {isVip ? "👑" : "✦"}
                      </span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={`/create?plan=${pid}`}
                className={`mt-6 block rounded-full py-2.5 text-center text-xs font-bold transition ${
                  isVip
                    ? "bg-gradient-to-r from-yellow-100 via-amber-300 to-yellow-400 text-slate-950 shadow-[0_0_28px_rgba(251,191,36,0.4)] hover:brightness-105"
                    : isPremium
                      ? "bg-amber-300 text-slate-950 hover:bg-amber-200"
                      : "border border-white/20 text-white hover:bg-white/10"
                }`}
              >
                {p.priceInr === 0 ? "Preview Free" : isVip ? "Create Royal VIP 👑" : `Create with ${p.name}`}
              </Link>
            </div>
          );
        })}
      </div>

      {/* Reseller / Bulk Packs + Referral Banner */}
      <div className="mt-8 grid gap-4 rounded-3xl border border-amber-200/20 bg-white/[0.03] p-6 md:grid-cols-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-amber-300">Resellers &amp; Event Planners</p>
          <h3 className="mt-1 font-serif text-xl text-white">Bulk Link Packs &amp; Referrals</h3>
          <p className="mt-1 text-xs text-white/65">
            Give 1 card, get 1 card credit automatically on referrals. Try coupons{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-amber-200">SANTA50</code> or{" "}
            <code className="rounded bg-white/10 px-1.5 py-0.5 text-amber-200">FESTIVE20</code>.
          </p>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-3 md:col-span-2">
          {BULK_PACKS.map((pk) => (
            <div key={pk.id} className="rounded-2xl border border-white/10 bg-black/35 p-3.5">
              <p className="text-xs font-semibold text-white">{pk.label}</p>
              <p className="mt-1 font-serif text-2xl text-amber-200">₹{pk.priceInr}</p>
              <p className="text-[11px] text-white/55">₹{pk.perCardInr}/card · {pk.cards} custom links</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
