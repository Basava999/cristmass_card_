import Link from "next/link";
import { SCENE_THEMES } from "@/lib/themes";
import type { CardRecord } from "@/lib/types";

export default function SampleCardsShowcase({ cards }: { cards: CardRecord[] }) {
  return (
    <section id="samples" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-amber-300/85">Live Interactive Previews</p>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-4xl">
          Experience 3 Real SantaLive Cards
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-white/65">
          Tap any sample card below to watch the 5-second moonlit sleigh intro, rigged 3D Santa reading the scroll, and interactive surprises.
        </p>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {cards.slice(0, 3).map((c) => {
          const theme = SCENE_THEMES[c.theme];
          const isVip = c.plan === "business";
          const isPremium = c.plan === "premium";
          const tierPill =
            isVip
              ? "👑 Royal VIP ₹499"
              : isPremium
                ? "★ Premium ₹149"
                : c.plan === "basic"
                  ? "Basic ₹49"
                  : "Free Preview";
          return (
            <Link
              key={c.id}
              href={`/c/${c.slug}`}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br ${theme.previewGradient} p-6 transition duration-300 hover:-translate-y-1 ${
                isVip
                  ? "border-2 border-amber-300/75 shadow-[0_18px_60px_rgba(251,191,36,0.22)] hover:border-amber-200"
                  : "border border-amber-200/20 hover:border-amber-200/50 hover:shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-white/15 bg-black/40 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-amber-200">
                    {theme.name}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      isVip
                        ? "bg-gradient-to-r from-yellow-200 via-amber-300 to-yellow-400 text-slate-950 shadow"
                        : isPremium
                          ? "border border-amber-300/45 bg-amber-300/20 text-amber-100"
                          : "bg-white/10 text-white/75"
                    }`}
                  >
                    {tierPill}
                  </span>
                </div>
                <h3 className="mt-5 font-serif text-2xl font-semibold text-white group-hover:text-amber-100">
                  {c.content.title}
                </h3>
                <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-white/75">{c.content.messagePlain}</p>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs">
                <span className="text-amber-200/85">From {c.content.senderName}</span>
                <span className="font-semibold text-white group-hover:translate-x-0.5 transition">Open 3D Card →</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
