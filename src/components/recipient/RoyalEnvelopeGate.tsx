"use client";

import { useState } from "react";
import { SCENE_THEMES } from "@/lib/themes";
import type { CardRecord } from "@/lib/types";

function BaroqueCornerSvg({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden>
      <path d="M4 36 C4 16, 16 4, 36 4" stroke="url(#goldFiligree)" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M10 36 C10 21, 21 10, 36 10" stroke="url(#goldFiligree)" strokeWidth="1.1" strokeOpacity="0.7" />
      <circle cx="8" cy="8" r="2.6" fill="#fde68a" />
      <defs>
        <linearGradient id="goldFiligree" x1="0" y1="0" x2="40" y2="40">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function RoyalEnvelopeGate({
  card,
  onOpen,
}: {
  card: CardRecord;
  onOpen: () => void;
}) {
  const plan = card.plan || "premium";
  const isFree = plan === "free";
  const isBasic = plan === "basic";
  const isPremium = plan === "premium";
  const isVip = plan === "business";

  const theme = SCENE_THEMES[card.theme] || SCENE_THEMES["snowy-village"];
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [unsealing, setUnsealing] = useState(false);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isFree || e.pointerType !== "mouse" || unsealing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    const mult = isVip ? 15 : isPremium ? 13 : 8;
    setTilt({ rx: -ny * (mult - 1), ry: nx * mult });
  };

  const triggerUnseal = () => {
    if (unsealing) return;
    setUnsealing(true);
    setTimeout(
      () => {
        onOpen();
      },
      isFree ? 280 : isVip ? 920 : 840
    );
  };

  const particleCount = isFree ? 0 : isBasic ? 10 : isVip ? 44 : 28;
  const brandHeadline = card.content.customBrandName?.trim() || "ROYAL VIP EDITION";

  return (
    <div
      className={`fixed inset-0 z-30 flex items-center justify-center overflow-hidden p-4 ${isFree ? "backdrop-blur-[2px]" : "backdrop-blur-[4px]"}`}
      style={{
        background: isFree
          ? "radial-gradient(circle at 50% 35%, rgba(15,23,42,0.78), rgba(4,6,14,0.92))"
          : isVip
            ? `radial-gradient(circle at 50% 30%, rgba(127,29,29,0.52) 0%, ${theme.skyBottom}cc 52%, rgba(5,4,10,0.94) 100%)`
            : `radial-gradient(circle at 50% 35%, ${theme.skyBottom}78 0%, ${theme.skyTop}c4 68%, rgba(4,3,8,0.88) 100%)`,
      }}
    >
      {/* Tiered Ambient Stardust / Diamond Embers */}
      {particleCount > 0 && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          {Array.from({ length: particleCount }).map((_, i) => (
            <span
              key={i}
              className={`absolute ${isVip && i % 3 === 0 ? "rotate-45 rounded-[1px]" : "rounded-full"}`}
              style={{
                width: `${(isVip ? 2.5 : 2) + (i % 3) * 1.5}px`,
                height: `${(isVip ? 2.5 : 2) + (i % 3) * 1.5}px`,
                background: i % 2 === 0 ? "#fde68a" : isVip ? "#f59e0b" : theme.accentHex,
                left: `${(i * 17 + 5) % 96}%`,
                top: `${(i * 23 + 9) % 92}%`,
                opacity: (isBasic ? 0.3 : 0.45) + (i % 4) * 0.12,
                boxShadow: `0 0 ${isVip ? 14 : 10}px ${isVip ? "#fde68a" : theme.accentHex}`,
                animation: `snowDrift2D ${6 + (i % 5) * 1.3}s linear ${(i * 0.35) % 4}s infinite`,
              }}
            />
          ))}
        </div>
      )}

      {/* Bright Golden Unseal Burst Overlay (Royal VIP) */}
      {isVip && unsealing && (
        <div aria-hidden className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center">
          <div
            className="h-96 w-96 rounded-full bg-[radial-gradient(circle,rgba(254,240,138,0.85)_0%,rgba(245,158,11,0.35)_45%,transparent_72%)]"
            style={{ animation: "unsealFlare 0.9s ease-out forwards" }}
          />
        </div>
      )}

      {/* Perspective Container */}
      <div
        onPointerMove={handleMove}
        onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
        className="relative w-full max-w-md"
        style={{ perspective: isFree ? undefined : "1300px" }}
      >
        {/* Outer 24K Conic Rotating Halo Wrapper on Royal VIP */}
        <div
          className={`relative transition-all duration-700 ${
            unsealing ? "scale-105 opacity-0" : "scale-100 opacity-100"
          } ${isVip ? "overflow-hidden rounded-[34px] p-[2px] shadow-[0_38px_120px_rgba(0,0,0,0.92),0_0_85px_rgba(251,191,36,0.34)]" : ""}`}
          style={{
            transform: isFree ? undefined : `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transformStyle: isFree ? undefined : "preserve-3d",
          }}
        >
          {isVip && (
            <div
              aria-hidden
              className="animate-royal-spin pointer-events-none absolute -inset-[55%] opacity-90"
              style={{
                background:
                  "conic-gradient(from 0deg, #f59e0b, #fef08a, #78350f, #fde68a, #b45309, #fffbeb, #f59e0b)",
              }}
            />
          )}

          <div
            className={`relative overflow-hidden ${
              isFree
                ? "rounded-3xl border border-white/15 bg-[#0b0e18]/95 p-6 shadow-2xl"
                : isBasic
                  ? "rounded-[28px] border border-amber-200/35 p-2 shadow-[0_26px_80px_rgba(0,0,0,0.85)]"
                  : isVip
                    ? "rounded-[32px] border border-amber-300/65 p-[10px]"
                    : "rounded-[32px] border border-amber-300/55 p-[10px] shadow-[0_36px_110px_rgba(0,0,0,0.88),0_0_65px_rgba(251,191,36,0.22)]"
            }`}
            style={{
              background: isFree
                ? undefined
                : isVip
                  ? `radial-gradient(circle at 50% 18%, rgba(251,191,36,0.2), transparent 55%), linear-gradient(155deg, ${theme.skyBottom} 0%, #240914 52%, #07050b 100%)`
                  : `linear-gradient(155deg, ${theme.skyBottom} 0%, #140915 55%, #08070f 100%)`,
            }}
          >
            {/* Metallic Diagonal Gold Sheen Sweep (Premium & Royal VIP) */}
            {(isPremium || isVip) && (
              <div
                aria-hidden
                className="animate-gold-sheen pointer-events-none absolute inset-y-0 -left-1/3 z-30 w-1/3 bg-gradient-to-r from-transparent via-amber-200/20 to-transparent"
              />
            )}

            {/* Triangular 3D Folding Top Flap (Basic, Premium, Royal VIP) */}
            {!isFree && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 z-10 h-28 transition-all duration-700"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 50% 94%)",
                  background: isVip
                    ? "linear-gradient(180deg, rgba(127,29,29,0.94) 0%, rgba(17,12,24,0.95) 100%)"
                    : `linear-gradient(180deg, ${theme.skyBottom}ee 0%, rgba(12,16,38,0.92) 100%)`,
                  borderTop: isVip ? "2px solid rgba(254, 240, 138, 0.75)" : "2px solid rgba(253, 230, 138, 0.45)",
                  transformOrigin: "top center",
                  transform: unsealing ? "rotateX(-176deg)" : "rotateX(0deg)",
                  opacity: unsealing ? 0.15 : 0.94,
                }}
              />
            )}

            {/* Inner Frame */}
            <div
              className={`relative z-20 text-center transition-transform duration-700 ${
                isFree
                  ? "px-2 py-2"
                  : isBasic
                    ? "rounded-[22px] border border-amber-200/25 px-5 pb-7 pt-12 sm:px-7"
                    : "rounded-[24px] border border-amber-200/40 px-6 pb-8 pt-14 sm:px-8 sm:pb-10"
              }`}
              style={{
                transform: !isFree && unsealing ? "translateY(-24px) scale(1.03)" : "translateY(0px)",
              }}
            >
              {/* Royal VIP SVG Baroque Filigree vs Premium Sparkles */}
              {isVip ? (
                <>
                  <BaroqueCornerSvg className="pointer-events-none absolute left-2.5 top-2.5 h-8 w-8" />
                  <BaroqueCornerSvg className="pointer-events-none absolute right-2.5 top-2.5 h-8 w-8 rotate-90" />
                  <BaroqueCornerSvg className="pointer-events-none absolute bottom-2.5 right-2.5 h-8 w-8 rotate-180" />
                  <BaroqueCornerSvg className="pointer-events-none absolute bottom-2.5 left-2.5 h-8 w-8 -rotate-90" />
                </>
              ) : isPremium ? (
                <>
                  <span className="absolute left-3 top-3 text-xs text-amber-300/75" aria-hidden>✦</span>
                  <span className="absolute right-3 top-3 text-xs text-amber-300/75" aria-hidden>✦</span>
                  <span className="absolute bottom-3 left-3 text-xs text-amber-300/75" aria-hidden>✦</span>
                  <span className="absolute bottom-3 right-3 text-xs text-amber-300/75" aria-hidden>✦</span>
                </>
              ) : null}

              {/* Prestige Crest on Royal VIP */}
              {isVip && (
                <div className="mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-amber-300/65 bg-gradient-to-r from-amber-300/20 via-yellow-200/20 to-amber-400/20 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.26em] text-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.3)]">
                  👑 {brandHeadline}
                </div>
              )}

              <p
                className={`text-[11px] font-semibold uppercase tracking-[0.28em] ${
                  isFree ? "text-white/60" : isBasic ? "text-amber-100/80" : "text-amber-200/95"
                }`}
              >
                {isFree
                  ? `Preview For ${card.content.recipientName}`
                  : isBasic
                    ? `✧ 3D Sleigh Card For ${card.content.recipientName}`
                    : `✦ Special 3D Sky Delivery For ${card.content.recipientName}`}
              </p>

              <h1
                className={`mt-3 font-serif font-bold leading-tight text-white ${
                  isFree
                    ? "text-2xl sm:text-3xl"
                    : "text-3xl drop-shadow-[0_2px_18px_rgba(251,191,36,0.32)] sm:text-4xl"
                }`}
              >
                {card.content.title}
              </h1>

              <div
                className={`mx-auto my-4 h-px ${
                  isFree
                    ? "w-14 bg-white/20"
                    : "w-24 bg-gradient-to-r from-transparent via-amber-300/80 to-transparent"
                }`}
              />

              <p className="text-xs text-white/75">
                Sent with warmth by{" "}
                <strong className={isFree ? "font-semibold text-white" : "font-semibold text-amber-200"}>
                  {card.content.senderName}
                </strong>
              </p>

              {/* CTA & Wax Seal Controls */}
              {isFree ? (
                <div className="mt-7">
                  <button
                    type="button"
                    onClick={triggerUnseal}
                    className="min-h-12 w-full rounded-full bg-white px-6 py-3 text-sm font-bold text-slate-950 shadow-md transition hover:bg-white/90"
                  >
                    {unsealing ? "Opening Preview…" : "Open Free Preview"}
                  </button>
                </div>
              ) : (
                <div className="relative mt-7 flex flex-col items-center">
                  <button
                    type="button"
                    onClick={triggerUnseal}
                    className={`group relative flex items-center justify-center rounded-full text-slate-950 transition duration-300 hover:scale-110 active:scale-95 ${
                      isBasic
                        ? "min-h-16 min-w-16 border border-amber-100/70 bg-gradient-to-br from-amber-100 via-amber-200 to-amber-500 p-4 shadow-[0_0_24px_rgba(251,191,36,0.35)]"
                        : isVip
                          ? "min-h-24 min-w-24 border-2 border-yellow-100 bg-[radial-gradient(circle_at_30%_28%,#fffbeb_0%,#fbbf24_42%,#92400e_100%)] p-5 shadow-[0_0_60px_rgba(251,191,36,0.8),inset_0_2px_8px_rgba(255,255,255,0.85)]"
                          : "min-h-20 min-w-20 border-2 border-amber-100/80 bg-[radial-gradient(circle_at_32%_28%,#fff7c2_0%,#f5c451_45%,#b45309_100%)] p-5 shadow-[0_0_45px_rgba(251,191,36,0.6),inset_0_2px_6px_rgba(255,255,255,0.7)]"
                    }`}
                    aria-label="Break golden wax seal and open 3D card"
                  >
                    {(isPremium || isVip) && (
                      <span className="pointer-events-none absolute -inset-2 animate-ping rounded-full border border-amber-300/50 opacity-50" />
                    )}
                    {isVip && (
                      <span className="pointer-events-none absolute -inset-3.5 rounded-full border border-dashed border-amber-200/70" />
                    )}
                    <span className={`font-serif font-bold tracking-tight ${isVip ? "text-3xl" : "text-2xl"}`}>
                      {isBasic ? "✧" : isVip ? "👑" : "✦"}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={triggerUnseal}
                    className={`mt-5 min-h-12 w-full rounded-full px-6 py-3 text-sm font-bold text-slate-950 transition hover:brightness-105 ${
                      isBasic
                        ? "bg-amber-200 shadow-lg"
                        : isVip
                          ? "bg-gradient-to-r from-amber-100 via-yellow-300 to-amber-500 shadow-[0_0_44px_rgba(251,191,36,0.65)]"
                          : "bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 shadow-[0_0_32px_rgba(251,191,36,0.45)]"
                    }`}
                  >
                    {unsealing
                      ? "Santa Is Taking Off…"
                      : isBasic
                        ? "Watch Santa's Sleigh Arrive ✧"
                        : isVip
                          ? "Unseal Royal VIP Sky Delivery 👑"
                          : "Unseal & Watch Santa Fly In ✦"}
                  </button>
                </div>
              )}

              <p className={`mt-4 text-[11px] ${isVip ? "font-medium text-amber-200/80" : "text-white/55"}`}>
                {isFree
                  ? "Basic 3D-Lite Card · SantaLive Free"
                  : isBasic
                    ? "2-Reindeer Sky Arrival · Zero Watermark · Clickable PDF"
                    : isVip
                      ? "6-Reindeer Royal Guard · 24K Moon Portal · Starlight Carpet · 10-Shell Finale"
                      : "4-Reindeer + Rudolph · GLSL Aurora · 5-Shell Fireworks · Voice & Music"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
