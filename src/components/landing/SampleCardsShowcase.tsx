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
          return (
            <Link
              key={c.id}
              href={`/c/${c.slug}`}
              className={`group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-amber-200/20 bg-gradient-to-br ${theme.previewGradient} p-6 transition duration-300 hover:-translate-y-1 hover:border-amber-200/50 hover:shadow-[0_20px_60px_rgba(0,0,0,0.65)]`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full border border-white/15 bg-black/35 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-amber-200">
                    {theme.name}
                  </span>
                  <span className="text-[11px] text-white/60">
                    {c.content.surpriseMode !== "none" ? `${c.content.surpriseMode.toUpperCase()} Reveal` : "3D Card"}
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
