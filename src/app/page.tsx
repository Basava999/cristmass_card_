import Link from "next/link";
import PricingSection from "@/components/landing/PricingSection";
import SampleCardsShowcase from "@/components/landing/SampleCardsShowcase";
import SnowGlobeHeroLazy from "@/components/landing/SnowGlobeHeroLazy";
import { dbStore } from "@/lib/db/store";
import { OCCASIONS } from "@/lib/themes";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const plans = dbStore.listPlans();
  const sampleSlugs = ["snowy-party", "warm-wish", "secret-gift"];
  const samples = sampleSlugs
    .map((s) => dbStore.getCardBySlug(s))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const festivalPacks = OCCASIONS.filter((o) => o.group === "festival_pack");

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#1c0b16_0%,#080b18_48%,#050409_100%)] text-white">
      {/* Top Navbar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-serif text-2xl font-bold tracking-tight text-white">
          <span className="text-amber-300" aria-hidden>
            ✦
          </span>
          SantaLive
        </Link>
        <nav className="flex items-center gap-3 text-xs sm:gap-5 sm:text-sm">
          <a href="#samples" className="hidden text-white/75 hover:text-white sm:inline">
            Samples
          </a>
          <a href="#pricing" className="hidden text-white/75 hover:text-white sm:inline">
            Pricing
          </a>
          <Link href="/dashboard" className="text-white/80 hover:text-white">
            Dashboard
          </Link>
          <Link
            href="/create"
            className="rounded-full bg-amber-300 px-4 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.35)] transition hover:bg-amber-200"
          >
            Create Free Preview
          </Link>
        </nav>
      </header>

      {/* Hero with Live 3D Snow-Globe Demo */}
      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-8 px-4 pb-12 pt-6 sm:px-6 lg:grid-cols-12 lg:pt-10">
          <div className="space-y-5 text-center lg:col-span-6 lg:text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-amber-300/10 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-amber-200">
              ✦ Built for WhatsApp &amp; Instagram · India UPI Ready
            </span>
            <h1 className="font-serif text-4xl font-bold leading-[1.08] text-white sm:text-5xl lg:text-6xl">
              Send a Living 3D{" "}
              <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-rose-300 bg-clip-text text-transparent">
                Santa Experience
              </span>{" "}
              as a Link
            </h1>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-white/75 sm:text-base lg:mx-0">
              Your guest taps a WhatsApp link, unlocks a 5-second moonlit sleigh intro, watches an animated 3D Santa read your personalized scroll aloud, shakes the snow-globe, unwraps gift surprises, and RSVPs in seconds — zero app install.
            </p>
            <div className="flex flex-col items-center gap-3 sm:flex-row lg:justify-start">
              <Link
                href="/create"
                className="w-full rounded-full bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 px-7 py-3.5 text-center text-sm font-bold text-slate-950 shadow-[0_0_36px_rgba(251,191,36,0.45)] transition hover:scale-[1.02] sm:w-auto"
              >
                Create Yours Free (Preview) →
              </Link>
              <Link
                href="/c/snowy-party"
                className="w-full rounded-full border border-white/20 bg-white/5 px-6 py-3.5 text-center text-sm font-medium text-white transition hover:bg-white/10 sm:w-auto"
              >
                Watch Live Sample Card
              </Link>
            </div>
            <p className="text-xs text-white/50">
              No login required to design &amp; preview · Mid-range Android 4G optimized · Automatic 2D low-end fallback
            </p>
          </div>

          <div className="lg:col-span-6">
            <div className="relative rounded-[32px] border border-amber-200/20 bg-gradient-to-b from-white/[0.05] to-black/35 p-3 shadow-[0_24px_90px_rgba(0,0,0,0.75)] backdrop-blur-md">
              <SnowGlobeHeroLazy />
            </div>
          </div>
        </section>

        <SampleCardsShowcase cards={samples} />
        <PricingSection plans={plans} />

        {/* Year-round Festival Template Packs */}
        <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
          <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300">Year-Round Engine</p>
                <h2 className="mt-1 font-serif text-2xl text-white sm:text-3xl">Same 3D Engine · Festival Template Packs</h2>
                <p className="mt-1 text-xs text-white/65">
                  Sell all year round with Diwali, Pongal, Eid, Birthday &amp; Wedding packs in the Creator Studio.
                </p>
              </div>
              <Link
                href="/create"
                className="shrink-0 rounded-full border border-amber-300/40 bg-amber-300/15 px-5 py-2.5 text-center text-xs font-semibold text-amber-100 hover:bg-amber-300/25"
              >
                Explore Studio →
              </Link>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {festivalPacks.map((fp) => (
                <Link
                  key={fp.id}
                  href={`/create?occasion=${fp.id}`}
                  className="rounded-full border border-white/15 bg-black/40 px-4 py-1.5 text-xs text-white/85 transition hover:border-amber-300/50 hover:text-amber-100"
                >
                  ✦ {fp.label}
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-black/40 px-4 py-8 text-xs text-white/55 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <p>© {new Date().getFullYear()} SantaLive · Original CC0/Procedural 3D Festive Cards</p>
          <div className="flex flex-wrap gap-5">
            <Link href="/admin/pricing" className="hover:text-white">
              Admin Pricing
            </Link>
            <Link href="/legal/privacy" className="hover:text-white">
              Privacy (DPDP/GDPR)
            </Link>
            <Link href="/legal/terms" className="hover:text-white">
              Terms
            </Link>
            <Link href="/legal/refunds" className="hover:text-white">
              Refunds
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
