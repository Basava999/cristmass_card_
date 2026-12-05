"use client";

import { motion } from "framer-motion";
import { SCENE_THEMES } from "@/lib/themes";
import type { MediaAssetItem, ThemeId } from "@/lib/types";

export default function FallbackParallaxScene({
  theme,
  treeLit,
  giftOpened,
  media,
  onToggleTree,
  onOpenGift,
  onTapSanta,
  onSelectPhoto,
}: {
  theme: ThemeId;
  treeLit: boolean;
  giftOpened: boolean;
  media: MediaAssetItem[];
  onToggleTree: () => void;
  onOpenGift: () => void;
  onTapSanta: () => void;
  onSelectPhoto: (m: MediaAssetItem) => void;
}) {
  const meta = SCENE_THEMES[theme] || SCENE_THEMES["snowy-village"];
  const photos = media.filter((m) => m.kind === "photo").slice(0, 5);

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-end overflow-hidden pb-28"
      style={{ background: `linear-gradient(180deg, ${meta.skyTop} 0%, ${meta.skyBottom} 68%, #09101f 100%)` }}
    >
      {/* Moon + Crossing Sleigh SVG */}
      <div className="pointer-events-none absolute right-8 top-14 h-24 w-24 rounded-full bg-amber-100/90 shadow-[0_0_50px_rgba(253,230,138,0.45)] sm:right-20" />
      <motion.div
        animate={{ x: ["-25vw", "110vw"], y: [10, -25, 10] }}
        transition={{ repeat: Infinity, duration: 18, ease: "linear" }}
        className="pointer-events-none absolute left-0 top-20 text-lg text-amber-200/85"
      >
        🛷 🦌 🦌 ✨
      </motion.div>

      {/* CSS Parallax Snowfall */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {Array.from({ length: 24 }).map((_, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-white/80"
            style={{
              width: `${3 + (i % 3) * 2}px`,
              height: `${3 + (i % 3) * 2}px`,
              left: `${(i * 19) % 100}%`,
              top: "-10px",
              animation: `snowDrift2D ${5 + (i % 5)}s linear ${(i * 0.4) % 5}s infinite`,
            }}
          />
        ))}
      </div>

      {/* Snowy Horizon */}
      <div className="absolute inset-x-0 bottom-0 h-32 rounded-t-[50%] bg-gradient-to-t from-slate-200 to-slate-300/90 opacity-95" />

      {/* Interactive Village Stage (Santa + Tree + Gift) */}
      <div className="relative z-10 flex items-end justify-center gap-6 px-4 sm:gap-12">
        <button
          type="button"
          onClick={onToggleTree}
          className="group flex flex-col items-center transition hover:scale-105"
          aria-label="Toggle tree lights"
        >
          <span className={`text-2xl transition ${treeLit ? "text-amber-300 drop-shadow-[0_0_14px_#fbbf24]" : "text-white/40"}`}>
            ✦
          </span>
          <div className="h-0 w-0 border-x-[38px] border-b-[96px] border-x-transparent border-b-emerald-900" />
          <span className="mt-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] text-amber-100">
            {treeLit ? "Lights On" : "Tap Tree"}
          </span>
        </button>

        <button
          type="button"
          onClick={onTapSanta}
          className="animate-float flex flex-col items-center"
          aria-label="Wave to Santa"
        >
          <div className="flex h-28 w-20 flex-col items-center justify-center rounded-t-full border-2 border-amber-200/40 bg-gradient-to-b from-rose-600 to-red-800 shadow-2xl">
            <div className="h-9 w-9 rounded-full bg-amber-100" />
            <div className="-mt-2 h-6 w-10 rounded-b-full bg-white" />
            <div className="mt-2 h-2 w-16 bg-zinc-900" />
          </div>
          <span className="mt-1 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] text-white">Santa (2D Safe)</span>
        </button>

        <button
          type="button"
          onClick={onOpenGift}
          className="group flex flex-col items-center transition hover:scale-110"
          aria-label="Open Santa's gift and card"
        >
          <div
            className={`flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-amber-200 bg-gradient-to-br from-rose-600 to-red-800 text-2xl shadow-[0_0_32px_rgba(251,191,36,0.55)] ${
              giftOpened ? "ring-4 ring-amber-300/70" : "animate-bounce"
            }`}
          >
            🎁
          </div>
          <span className="mt-1.5 rounded-full bg-amber-300 px-3 py-0.5 text-[10px] font-bold text-slate-950 shadow">
            {giftOpened ? "Card Opened ✦" : "Tap Gift & Card"}
          </span>
        </button>
      </div>

      {photos.length > 0 && (
        <div className="relative z-10 mt-4 flex gap-2">
          {photos.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPhoto(p)}
              className="h-10 w-10 overflow-hidden rounded-full border-2 border-amber-300 shadow-lg"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.url} alt={p.caption || "Ornament"} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
