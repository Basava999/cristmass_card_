"use client";

import { useEffect, useRef, useState } from "react";
import type { CardContent } from "@/lib/types";
import { buildUpiDeepLink, getPartnerVoucherStatus } from "@/lib/vouchers";

export default function SurpriseUnlockModal({
  content,
  onClose,
  onUnlocked,
}: {
  content: CardContent;
  onClose: () => void;
  onUnlocked: () => void;
}) {
  const [unlocked, setUnlocked] = useState(content.surpriseMode === "none");
  const [countdownText, setCountdownText] = useState<string | null>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement>(null);
  const scratchedPct = useRef(0);

  // Optional unlock date/time countdown gate
  useEffect(() => {
    if (!content.unlockAtIso) {
      setCountdownText(null);
      return;
    }
    const target = new Date(content.unlockAtIso).getTime();
    const tick = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setCountdownText(null);
        return;
      }
      const hrs = Math.floor(diff / 3600_000);
      const mins = Math.floor((diff % 3600_000) / 60_000);
      const secs = Math.floor((diff % 60_000) / 1000);
      setCountdownText(`${hrs}h ${mins}m ${secs}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [content.unlockAtIso]);

  // Shake detection for "shake" mode
  useEffect(() => {
    if (unlocked || countdownText || content.surpriseMode !== "shake") return;
    const onMotion = (e: DeviceMotionEvent) => {
      const a = e.accelerationIncludingGravity;
      if (!a) return;
      const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
      if (mag > 22) {
        setUnlocked(true);
        onUnlocked();
      }
    };
    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }, [unlocked, countdownText, content.surpriseMode, onUnlocked]);

  // Golden foil canvas for "scratch" mode
  useEffect(() => {
    if (unlocked || countdownText || content.surpriseMode !== "scratch") return;
    const c = scratchCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, "#fbbf24");
    grad.addColorStop(0.5, "#fde68a");
    grad.addColorStop(1, "#d97706");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    ctx.fillStyle = "#451a03";
    ctx.font = "bold 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SCRATCH GOLD FOIL TO UNLOCK ✦", c.width / 2, c.height / 2 + 5);

    let drawing = false;
    const scratchAt = (clientX: number, clientY: number) => {
      const rect = c.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * c.width;
      const y = ((clientY - rect.top) / rect.height) * c.height;
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
      scratchedPct.current += 4;
      if (scratchedPct.current >= 100) {
        setUnlocked(true);
        onUnlocked();
      }
    };
    const down = (e: PointerEvent) => {
      drawing = true;
      scratchAt(e.clientX, e.clientY);
    };
    const move = (e: PointerEvent) => {
      if (drawing) scratchAt(e.clientX, e.clientY);
    };
    const up = () => {
      drawing = false;
    };
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [unlocked, countdownText, content.surpriseMode, onUnlocked]);

  const upiUrl = buildUpiDeepLink(content.gift);
  const voucherStatus = getPartnerVoucherStatus(content.gift);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gift and surprise reveal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-3xl border border-amber-300/35 bg-[#0c0a16] p-6 text-center text-white shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close surprise box"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
        >
          ×
        </button>

        <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-amber-300">Santa&apos;s Gift Box</p>
        <h2 className="mt-1 font-serif text-2xl font-bold text-white">
          {unlocked ? "Surprise Unlocked!" : "A Hidden Gift Awaits"}
        </h2>

        {countdownText ? (
          <div className="mt-5 rounded-2xl border border-amber-300/25 bg-amber-300/10 p-5">
            <p className="text-xs text-white/75">The sender sealed this gift until the countdown finishes:</p>
            <p className="mt-2 font-mono text-2xl font-bold text-amber-200">{countdownText}</p>
          </div>
        ) : !unlocked ? (
          <div className="mt-5 space-y-4">
            {content.surpriseMode === "scratch" ? (
              <div className="relative overflow-hidden rounded-2xl border border-amber-300/50 bg-black">
                <canvas ref={scratchCanvasRef} width={340} height={150} className="h-36 w-full cursor-crosshair touch-none" />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setUnlocked(true);
                  onUnlocked();
                }}
                className="mx-auto flex h-32 w-32 items-center justify-center rounded-full border-2 border-amber-200 bg-gradient-to-b from-amber-200 to-amber-500 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_0_45px_rgba(251,191,36,0.65)] transition hover:scale-105 active:scale-95"
              >
                {content.surpriseMode === "shake" ? "Shake Phone\nor Tap!" : "Tap to Open"}
              </button>
            )}
          </div>
        ) : (
          <div className="mt-4 space-y-4 text-left">
            {content.gift.voucherNote && (
              <div className="rounded-2xl border border-amber-300/25 bg-amber-300/10 p-4 text-center">
                <p className="font-serif text-lg text-amber-100">&ldquo;{content.gift.voucherNote}&rdquo;</p>
              </div>
            )}

            {content.gift.enabled && content.gift.mode === "upi_gift" && (
              <div className="rounded-2xl border border-white/15 bg-white/5 p-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Phase 2 · Santa&apos;s UPI / Wishlist Gift Box
                </p>
                {content.gift.upiId && (
                  <p className="text-xs text-white/80">
                    UPI ID: <code className="rounded bg-black/50 px-2 py-0.5 text-amber-200">{content.gift.upiId}</code>
                    {content.gift.amountInr ? ` · ₹${content.gift.amountInr}` : ""}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 pt-1">
                  {upiUrl && (
                    <a
                      href={upiUrl}
                      className="min-h-11 flex-1 rounded-full bg-emerald-400 px-4 py-2.5 text-center text-xs font-bold text-slate-950 hover:bg-emerald-300"
                    >
                      Open UPI App (GPay / PhonePe)
                    </a>
                  )}
                  {content.gift.wishlistUrl && (
                    <a
                      href={content.gift.wishlistUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-11 flex-1 rounded-full border border-white/25 px-4 py-2.5 text-center text-xs font-medium text-white hover:bg-white/10"
                    >
                      Open Gift / Wishlist Link ↗
                    </a>
                  )}
                </div>
              </div>
            )}

            {content.gift.enabled && content.gift.mode === "partner_voucher" && (
              <div className="rounded-2xl border border-white/15 bg-white/5 p-4 text-xs">
                <p className="font-semibold text-amber-200">
                  Partner Voucher ({voucherStatus.provider}) · {voucherStatus.active ? "LIVE" : "Feature-Flagged Preview"}
                </p>
                {voucherStatus.active ? (
                  <p className="mt-1">
                    {voucherStatus.brand} Code:{" "}
                    <code className="rounded bg-black/60 px-2 py-0.5 text-emerald-300">{voucherStatus.code}</code>
                  </p>
                ) : (
                  <p className="mt-1 text-white/70">{voucherStatus.refundPolicyNote}</p>
                )}
              </div>
            )}

            {content.media.filter((m) => m.kind === "photo").length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {content.media
                  .filter((m) => m.kind === "photo")
                  .slice(0, 4)
                  .map((m) => (
                    <div key={m.id} className="overflow-hidden rounded-xl border border-white/15 bg-black/40">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={m.url} alt={m.caption || "Memory"} className="h-24 w-full object-cover" />
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
