"use client";

import { useState } from "react";
import { SCENE_THEMES } from "@/lib/themes";
import type { CardRecord } from "@/lib/types";

export default function RoyalEnvelopeGate({
  card,
  onOpen,
}: {
  card: CardRecord;
  onOpen: () => void;
}) {
  const theme = SCENE_THEMES[card.theme] || SCENE_THEMES["snowy-village"];
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [unsealing, setUnsealing] = useState(false);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || unsealing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ rx: -ny * 12, ry: nx * 14 });
  };

  const triggerUnseal = () => {
    if (unsealing) return;
    setUnsealing(true);
    setTimeout(() => {
      onOpen();
    }, 840);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center overflow-hidden p-4 backdrop-blur-[3px]"
      style={{
        background: `radial-gradient(circle at 50% 35%, ${theme.skyBottom}78 0%, ${theme.skyTop}c4 68%, rgba(4,3,8,0.88) 100%)`,
      }}
    >
      {/* Ambient Floating Gold Dust */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        {Array.from({ length: 24 }).map((_, i) => (
          <span
            key={i}
            className="absolute rounded-full"
            style={{
              width: `${2 + (i % 3) * 1.5}px`,
              height: `${2 + (i % 3) * 1.5}px`,
              background: i % 2 === 0 ? "#fde68a" : theme.accentHex,
              left: `${(i * 17 + 5) % 96}%`,
              top: `${(i * 23 + 9) % 92}%`,
              opacity: 0.45 + (i % 4) * 0.12,
              boxShadow: `0 0 10px ${theme.accentHex}`,
              animation: `snowDrift2D ${6 + (i % 5) * 1.3}s linear ${(i * 0.35) % 4}s infinite`,
            }}
          />
        ))}
      </div>

      {/* 3D Perspective Royal Velvet Envelope */}
      <div
        onPointerMove={handleMove}
        onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
        className="relative w-full max-w-md"
        style={{ perspective: "1300px" }}
      >
        <div
          className={`relative overflow-hidden rounded-[32px] border border-amber-300/50 p-[10px] shadow-[0_36px_110px_rgba(0,0,0,0.88),0_0_65px_rgba(251,191,36,0.2)] transition-all duration-700 ${
            unsealing ? "scale-105 opacity-0" : "scale-100 opacity-100"
          }`}
          style={{
            transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transformStyle: "preserve-3d",
            background: `linear-gradient(155deg, ${theme.skyBottom} 0%, #140915 55%, #08070f 100%)`,
          }}
        >
          {/* Triangular 3D Folding Top Flap */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 transition-all duration-700"
            style={{
              clipPath: "polygon(0 0, 100% 0, 50% 94%)",
              background: `linear-gradient(180deg, ${theme.skyBottom}ee 0%, rgba(12,16,38,0.92) 100%)`,
              borderTop: "2px solid rgba(253, 230, 138, 0.45)",
              transformOrigin: "top center",
              transform: unsealing ? "rotateX(-176deg)" : "rotateX(0deg)",
              opacity: unsealing ? 0.15 : 0.92,
            }}
          />

          {/* Inner Couture Gold-Foil Border */}
          <div
            className="relative z-20 rounded-[24px] border border-amber-200/35 px-6 pb-8 pt-14 text-center transition-transform duration-700 sm:px-8 sm:pb-10"
            style={{
              transform: unsealing ? "translateY(-24px) scale(1.03)" : "translateY(0px)",
            }}
          >
            <span className="absolute left-3 top-3 text-xs text-amber-300/75" aria-hidden>✦</span>
            <span className="absolute right-3 top-3 text-xs text-amber-300/75" aria-hidden>✦</span>
            <span className="absolute bottom-3 left-3 text-xs text-amber-300/75" aria-hidden>✦</span>
            <span className="absolute bottom-3 right-3 text-xs text-amber-300/75" aria-hidden>✦</span>

            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-amber-200/90">
              ✦ Special 3D Sky Delivery For {card.content.recipientName}
            </p>

            <h1 className="mt-3 font-serif text-3xl font-bold leading-tight text-white drop-shadow-[0_2px_18px_rgba(251,191,36,0.3)] sm:text-4xl">
              {card.content.title}
            </h1>

            <div className="mx-auto my-4 h-px w-20 bg-gradient-to-r from-transparent via-amber-300/70 to-transparent" />

            <p className="text-xs text-white/75">
              Sent with warmth by{" "}
              <strong className="font-semibold text-amber-200">{card.content.senderName}</strong>
            </p>

            {/* 3D Sculpted Golden Wax Seal CTA */}
            <div className="relative mt-7 flex flex-col items-center">
              <button
                type="button"
                onClick={triggerUnseal}
                className="group relative flex min-h-20 min-w-20 items-center justify-center rounded-full border-2 border-amber-100/80 bg-[radial-gradient(circle_at_32%_28%,#fff7c2_0%,#f5c451_45%,#b45309_100%)] p-5 text-slate-950 shadow-[0_0_45px_rgba(251,191,36,0.6),inset_0_2px_6px_rgba(255,255,255,0.7)] transition duration-300 hover:scale-110 active:scale-95"
                aria-label="Break golden wax seal and open 3D card"
              >
                <span className="pointer-events-none absolute -inset-2 animate-ping rounded-full border border-amber-300/45 opacity-45" />
                <span className="font-serif text-2xl font-bold tracking-tight">✦</span>
              </button>

              <button
                type="button"
                onClick={triggerUnseal}
                className="mt-5 min-h-12 w-full rounded-full bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-[0_0_32px_rgba(251,191,36,0.45)] transition hover:brightness-105"
              >
                {unsealing ? "Santa Is Taking Off…" : "Look Up & Watch Santa Arrive ✦"}
              </button>
            </div>

            <p className="mt-4 text-[11px] text-white/55">
              Includes 3D Sky &amp; Aurora · Fireworks · Music · Live Scroll
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
