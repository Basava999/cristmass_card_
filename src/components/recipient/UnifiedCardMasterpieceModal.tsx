"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import type { CardContent, PlanId } from "@/lib/types";
import { buildUpiDeepLink, getPartnerVoucherStatus } from "@/lib/vouchers";

function ModalCornerSvg({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden>
      <path d="M3 33 C3 15, 15 3, 33 3" stroke="#fde68a" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="7" cy="7" r="2.2" fill="#fef08a" />
    </svg>
  );
}

export default function UnifiedCardMasterpieceModal({
  slug,
  plan = "premium",
  content,
  shareUrl,
  onReplayVoice,
  onLaunchFireworks,
  onClose,
}: {
  slug: string;
  plan?: PlanId;
  content: CardContent;
  shareUrl: string;
  onReplayVoice: () => void;
  onLaunchFireworks?: () => void;
  onClose: () => void;
}) {
  const isFree = plan === "free";
  const isBasic = plan === "basic";
  const isPremium = plan === "premium";
  const isVip = plan === "business";
  const qrRef = useRef<HTMLCanvasElement>(null);
  const scratchCanvasRef = useRef<HTMLCanvasElement>(null);
  const scratchedPct = useRef(0);

  const [giftUnlocked, setGiftUnlocked] = useState(content.surpriseMode !== "scratch");
  const [countdownText, setCountdownText] = useState<string | null>(null);

  const [rsvpName, setRsvpName] = useState("");
  const [rsvpStatus, setRsvpStatus] = useState<"yes" | "maybe" | "no">("yes");
  const [attendees, setAttendees] = useState(1);
  const [rsvpSent, setRsvpSent] = useState<string | null>(null);

  const [replyName, setReplyName] = useState("");
  const [replyMsg, setReplyMsg] = useState("");
  const [replySent, setReplySent] = useState(false);
  const [reported, setReported] = useState(false);
  const [finaleLaunched, setFinaleLaunched] = useState(false);

  useEffect(() => {
    if (!qrRef.current || !shareUrl) return;
    QRCode.toCanvas(qrRef.current, shareUrl, {
      width: 136,
      margin: 1,
      color: { dark: "#090d1a", light: "#fffcf2" },
    }).catch(() => {});
  }, [shareUrl]);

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

  useEffect(() => {
    if (giftUnlocked || countdownText || content.surpriseMode !== "scratch") return;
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
    ctx.font = "bold 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SCRATCH GOLD FOIL TO REVEAL GIFT ✦", c.width / 2, c.height / 2 + 5);

    let drawing = false;
    const scratchAt = (clientX: number, clientY: number) => {
      const rect = c.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * c.width;
      const y = ((clientY - rect.top) / rect.height) * c.height;
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
      scratchedPct.current += 5;
      if (scratchedPct.current >= 100) setGiftUnlocked(true);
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
  }, [giftUnlocked, countdownText, content.surpriseMode]);

  const mapsUrl =
    content.lat != null && content.lng != null
      ? `https://www.google.com/maps/search/?api=1&query=${content.lat},${content.lng}`
      : content.addressText
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(content.addressText)}`
        : null;

  const upiUrl = buildUpiDeepLink(content.gift);
  const voucherStatus = getPartnerVoucherStatus(content.gift);
  const hasEventInfo = Boolean(content.eventDateTime || content.venueName || content.addressText || content.dressCode);
  const hasGiftInfo = Boolean(content.gift.enabled || content.gift.voucherNote);

  const submitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/cards/${slug}/rsvp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestName: rsvpName, status: rsvpStatus, attendeeCount: attendees }),
    });
    if (res.ok) {
      setRsvpSent(`RSVP confirmed for ${rsvpName} (${rsvpStatus.toUpperCase()})!`);
      setRsvpName("");
    }
  };

  const submitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/cards/${slug}/reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestName: replyName, message: replyMsg }),
    });
    if (res.ok) {
      setReplySent(true);
      setReplyName("");
      setReplyMsg("");
    }
  };

  const reportAbuse = async () => {
    await fetch(`/api/cards/${slug}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "User flagged via card dialog" }),
    });
    setReported(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Unwrapped SantaLive Greeting Card and Invitation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-3 backdrop-blur-md sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative max-h-[92dvh] w-full max-w-xl overflow-y-auto text-white ${
          isFree
            ? "rounded-3xl border border-white/15 bg-[#0b0e18] p-2 shadow-2xl"
            : isBasic
              ? "rounded-[28px] border border-amber-200/35 bg-[#0b0a16]/95 p-2 shadow-2xl"
              : isVip
                ? "overflow-hidden rounded-[34px] p-[2px] shadow-[0_38px_120px_rgba(0,0,0,0.94),0_0_80px_rgba(251,191,36,0.3)]"
                : "rounded-[32px] border border-amber-300/55 bg-[radial-gradient(circle_at_top,rgba(251,191,36,0.16),rgba(13,10,20,0.96)_52%)] p-[10px] shadow-[0_32px_100px_rgba(0,0,0,0.92)]"
        }`}
      >
        {isVip && (
          <div
            aria-hidden
            className="animate-royal-spin pointer-events-none absolute -inset-[55%] opacity-85"
            style={{
              background: "conic-gradient(from 0deg, #f59e0b, #fef08a, #78350f, #fde68a, #b45309, #fffbeb, #f59e0b)",
            }}
          />
        )}

        <div
          className={`relative overflow-hidden ${
            isVip
              ? "rounded-[32px] border border-amber-300/60 bg-[radial-gradient(circle_at_top,rgba(251,191,36,0.22),rgba(20,9,18,0.97)_48%,#07050c_100%)] p-5 sm:p-7"
              : isFree
                ? "rounded-[20px] p-4 sm:p-6"
                : isBasic
                  ? "rounded-[22px] border border-amber-200/20 p-5 sm:p-6"
                  : "rounded-[24px] border border-amber-200/35 p-5 sm:p-7"
          }`}
        >
          {(isPremium || isVip) && (
            <div
              aria-hidden
              className="animate-gold-sheen pointer-events-none absolute inset-y-0 -left-1/3 z-0 w-1/3 bg-gradient-to-r from-transparent via-amber-200/15 to-transparent"
            />
          )}
          {isVip && (
            <>
              <ModalCornerSvg className="pointer-events-none absolute left-3 top-3 h-7 w-7" />
              <ModalCornerSvg className="pointer-events-none absolute right-14 top-3 h-7 w-7 rotate-90" />
              <ModalCornerSvg className="pointer-events-none absolute bottom-3 right-3 h-7 w-7 rotate-180" />
              <ModalCornerSvg className="pointer-events-none absolute bottom-3 left-3 h-7 w-7 -rotate-90" />
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Return to 3D scene"
            className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-lg text-white hover:bg-white/20"
          >
            ×
          </button>

          {/* 1. Tiered Greeting Card Scroll */}
          <section className="relative z-10 text-center">
            {isVip ? (
              <div className="mb-2.5 flex flex-col items-center gap-1.5">
                <span className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-amber-200 bg-gradient-to-br from-amber-100 via-yellow-300 to-amber-600 text-xl shadow-[0_0_24px_rgba(251,191,36,0.65)]">
                  👑
                </span>
                <span className="rounded-full border border-amber-300/60 bg-amber-400/15 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.26em] text-amber-200">
                  {content.customBrandName?.trim() || "ROYAL VIP COLLECTOR'S EDITION"}
                </span>
              </div>
            ) : isPremium ? (
              <div className="mb-2.5 flex flex-col items-center gap-1.5">
                <div className="h-1.5 w-24 rounded-full bg-gradient-to-r from-amber-700 via-amber-200 to-amber-700" />
                <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-amber-300/90">
                  ★ Premium Edition
                </span>
              </div>
            ) : (
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-white/50">
                {isFree ? "SantaLive Free Preview" : "SantaLive Classic Card"}
              </p>
            )}

            <p className={`text-[10px] font-semibold uppercase tracking-[0.3em] ${isFree ? "text-white/65" : "text-amber-300"}`}>
              ✦ Unwrapped For {content.recipientName} ✦
            </p>
            <h2
              className={`mt-1.5 font-serif text-3xl font-bold text-white ${
                isFree ? "" : "drop-shadow-[0_2px_14px_rgba(251,191,36,0.3)]"
              }`}
            >
              {content.title}
            </h2>

            <div
              className={`mt-4 rounded-2xl px-4 py-4 font-serif text-lg leading-relaxed [&_b]:text-amber-200 [&_i]:text-rose-200 [&_mark]:rounded [&_mark]:bg-amber-300/25 [&_mark]:px-1.5 ${
                isFree
                  ? "border border-white/10 bg-white/[0.04] text-white/90"
                  : isVip
                    ? "border border-amber-300/50 bg-gradient-to-b from-[#2b0f1c]/80 to-[#0e0914]/90 text-amber-50 shadow-inner"
                    : "border border-amber-300/25 bg-black/35 text-amber-50/95"
              }`}
              dangerouslySetInnerHTML={{ __html: content.messageHtml }}
            />

            {content.voiceCaptions && !isFree && !isBasic && (
              <p className="mt-2.5 text-xs italic text-white/65">
                Santa&apos;s Voice: &ldquo;{content.voiceCaptions}&rdquo;
              </p>
            )}

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5">
              <span className={`font-serif text-base italic ${isFree ? "text-white/75" : "text-amber-200"}`}>
                — With love, {content.senderName}
              </span>
              {(isPremium || isVip) && (
                <button
                  type="button"
                  onClick={onReplayVoice}
                  className="rounded-full border border-amber-300/45 bg-amber-300/15 px-3.5 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-300/25"
                >
                  🔊 Replay Santa&apos;s Voice
                </button>
              )}
              {isVip && onLaunchFireworks && (
                <button
                  type="button"
                  onClick={() => {
                    onLaunchFireworks();
                    setFinaleLaunched(true);
                    setTimeout(() => setFinaleLaunched(false), 1800);
                  }}
                  className="rounded-full bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 shadow-[0_0_24px_rgba(251,191,36,0.45)] hover:brightness-105"
                >
                  {finaleLaunched ? "🎆 Sky Finale Bursting! ✦" : "🎆 Launch 10-Shell Royal Grand Finale"}
                </button>
              )}
            </div>
            {isFree && (
              <div className="mt-3">
                <Link
                  href="/create?plan=premium"
                  className="inline-block rounded-full border border-amber-300/35 bg-amber-300/10 px-3.5 py-1 text-[11px] font-medium text-amber-200 hover:bg-amber-300/20"
                >
                  Unlock Sky Arrival, Gold Foil &amp; Voice →
                </Link>
              </div>
            )}
          </section>

          {/* 2. Unwrapped Gift Box Surprise */}
          {hasGiftInfo && (
            <section className="mt-5 rounded-2xl border border-amber-300/35 bg-amber-300/10 p-4 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-amber-200">
                🎁 Special Gift From {content.senderName}
              </p>
              {countdownText ? (
                <p className="mt-2 font-mono text-lg font-bold text-amber-100">Unlocks in {countdownText}</p>
              ) : !giftUnlocked && content.surpriseMode === "scratch" ? (
                <div className="mt-3">
                  <canvas
                    ref={scratchCanvasRef}
                    width={320}
                    height={110}
                    className="mx-auto w-full max-w-xs touch-none rounded-xl border border-amber-300/45"
                  />
                </div>
              ) : (
                <div className="mt-2 space-y-2.5">
                  {content.gift.voucherNote && (
                    <p className="font-serif text-base text-amber-50">{content.gift.voucherNote}</p>
                  )}
                  <div className="flex flex-wrap justify-center gap-2">
                    {upiUrl && (
                      <a
                        href={upiUrl}
                        className="rounded-full bg-emerald-400 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-300"
                      >
                        Open UPI Gift{content.gift.amountInr ? ` · ₹${content.gift.amountInr}` : ""} →
                      </a>
                    )}
                    {content.gift.wishlistUrl && (
                      <a
                        href={content.gift.wishlistUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full border border-amber-300/45 px-4 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-300/15"
                      >
                        View Gift / Wishlist ↗
                      </a>
                    )}
                  </div>
                  {content.gift.mode === "partner_voucher" && (
                    <p className="text-[11px] text-amber-100/70">{voucherStatus.refundPolicyNote}</p>
                  )}
                </div>
              )}
            </section>
          )}

          {/* 3. Event Details, Map & Scannable QR Pass */}
          {hasEventInfo && (
            <section
              className={`mt-5 flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between ${
                isVip
                  ? "border border-amber-300/50 bg-gradient-to-br from-amber-300/10 via-white/[0.04] to-black/50"
                  : "border border-white/15 bg-white/[0.04]"
              }`}
            >
              <div className="space-y-1.5 text-xs text-white/85">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-amber-300">Event Invitation Pass</p>
                  {isVip && (
                    <span className="rounded bg-amber-300/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                      VIP · #{slug.slice(0, 6).toUpperCase()}
                    </span>
                  )}
                </div>
                {content.eventDateTime && (
                  <p>
                    <strong className="text-amber-200">When:</strong> {content.eventDateTime.replace("T", " · ")}
                  </p>
                )}
                {content.venueName && (
                  <p>
                    <strong className="text-amber-200">Venue:</strong> {content.venueName}
                  </p>
                )}
                {content.addressText && <p className="text-white/65">{content.addressText}</p>}
                {content.dressCode && (
                  <p>
                    <strong className="text-amber-200">Dress Code:</strong> {content.dressCode}
                  </p>
                )}
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex min-h-9 items-center rounded-full bg-amber-300 px-4 text-xs font-bold text-slate-950 hover:bg-amber-200"
                  >
                    🗺 Open in Google Maps →
                  </a>
                )}
              </div>
              {shareUrl && (
                <div className="flex shrink-0 flex-col items-center">
                  <div className="rounded-xl border border-amber-300/50 bg-[#fffcf2] p-1.5">
                    <canvas ref={qrRef} className="h-28 w-28" />
                  </div>
                  <span className="mt-1 text-[10px] text-white/55">Scan to Re-open 3D</span>
                </div>
              )}
            </section>
          )}

          {/* 4. RSVP & Reply Wish */}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {content.rsvpEnabled && (
              <form onSubmit={submitRsvp} className="space-y-2 rounded-2xl border border-white/12 bg-white/[0.03] p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-200">Will You Join?</p>
                <input
                  type="text"
                  required
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  {(["yes", "maybe", "no"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRsvpStatus(s)}
                      className={`min-h-9 rounded-lg border text-[11px] font-semibold uppercase ${
                        rsvpStatus === s
                          ? "border-amber-300 bg-amber-300 text-slate-950"
                          : "border-white/15 bg-white/5 text-white/80"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-between text-xs text-white/75">
                  <span>Guests:</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={attendees}
                    onChange={(e) => setAttendees(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-16 rounded-lg border border-white/15 bg-black/45 px-2 py-1 text-center text-xs text-white"
                  />
                </div>
                <button type="submit" className="min-h-10 w-full rounded-full bg-amber-300 text-xs font-bold text-slate-950">
                  Confirm RSVP
                </button>
                {rsvpSent && <p className="text-[11px] text-emerald-300">{rsvpSent}</p>}
              </form>
            )}

            <form
              onSubmit={submitReply}
              className={`space-y-2 rounded-2xl border border-white/12 bg-white/[0.03] p-4 ${!content.rsvpEnabled ? "sm:col-span-2" : ""}`}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-200">
                Reply Wish to {content.senderName}
              </p>
              <input
                type="text"
                required
                value={replyName}
                onChange={(e) => setReplyName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white"
              />
              <textarea
                required
                rows={2}
                value={replyMsg}
                onChange={(e) => setReplyMsg(e.target.value)}
                placeholder="Write a warm thank-you wish…"
                className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="min-h-10 w-full rounded-full border border-amber-300/45 bg-amber-300/15 text-xs font-semibold text-amber-100 hover:bg-amber-300/25"
              >
                Send Reply Wish ✦
              </button>
              {replySent && <p className="text-[11px] text-emerald-300">Wish delivered to {content.senderName}!</p>}
            </form>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs">
            <Link
              href="/create"
              className="rounded-full bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 px-4 py-2 font-bold text-slate-950"
            >
              Create Your Own 3D Card →
            </Link>
            <button type="button" onClick={onClose} className="rounded-full border border-white/20 px-4 py-2 text-white/85 hover:bg-white/10">
              Back to 3D Scene
            </button>
          </div>

          <div className="mt-3 text-center">
            <button
              type="button"
              disabled={reported}
              onClick={reportAbuse}
              className="text-[11px] text-white/35 underline hover:text-white/65"
            >
              {reported ? "Reported for moderation review" : "Report inappropriate content"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
