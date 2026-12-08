"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  playSleighBellsIntro,
  playSparkleChime,
  playVoiceOrTts,
  setAudioMuted,
  startBackgroundMusic,
  stopBackgroundMusic,
  stopVoiceReading,
} from "@/lib/audio-engine";
import { resolveQualityTier, stepDownTier, type QualityTier } from "@/lib/quality";
import type { CardRecord, MediaAssetItem, PlanConfig } from "@/lib/types";
import type { SantaPose } from "../three/SantaCharacter";
import FallbackParallaxScene from "../three/FallbackParallaxScene";
import MagicalScrollOverlay from "./MagicalScrollOverlay";
import RoyalEnvelopeGate from "./RoyalEnvelopeGate";
import UnifiedCardMasterpieceModal from "./UnifiedCardMasterpieceModal";

const RecipientStage3D = dynamic(() => import("../three/RecipientStage3D"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-[#060b18]" />,
});

export default function RecipientExperience({
  card,
  plan,
  requiresPassword,
  previewControls,
}: {
  card: CardRecord;
  plan: PlanConfig;
  requiresPassword: boolean;
  previewControls?: { onEdit: () => void; onApprove: () => void };
}) {
  const [lockedByPassword, setLockedByPassword] = useState(requiresPassword);
  const [pwInput, setPwInput] = useState("");
  const [pwError, setPwError] = useState("");
  const [activeCard, setActiveCard] = useState(card);

  const [tier, setTier] = useState<QualityTier>("medium");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [started, setStarted] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [burstNonce, setBurstNonce] = useState(0);
  const [pose, setPose] = useState<SantaPose>("wave");
  const [showScroll, setShowScroll] = useState(false);
  const [treeLit, setTreeLit] = useState(true);
  const [giftOpened, setGiftOpened] = useState(false);
  const [cardModalOpen, setCardModalOpen] = useState(false);
  const [muted, setMuted] = useState(false);

  const [photoLightbox, setPhotoLightbox] = useState<MediaAssetItem | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [debugMode, setDebugMode] = useState(false);
  const shakeRef = useRef(0);

  useEffect(() => {
    setShareUrl(window.location.href);
    setDebugMode(new URL(window.location.href).searchParams.get("debug") === "1");
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const { tier: resolved, info } = resolveQualityTier(plan.lite3DOnly);
    setTier(resolved);

    // Log privacy-safe analytics view
    fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cardId: card.id,
        slug: card.slug,
        eventType: "view",
        qualityTier: resolved,
        inAppBrowser: info.inAppBrowser,
      }),
    }).catch(() => {});

    return () => {
      stopBackgroundMusic();
      stopVoiceReading();
    };
  }, [card.id, card.slug, plan.lite3DOnly]);

  const beginExperience = () => {
    setStarted(true);
    setPose("wave");
    setBurstNonce((n) => n + 1);
    playSleighBellsIntro();
    if (plan.allowsVoiceAndMusic) {
      startBackgroundMusic(activeCard.content.musicTrack);
    }
  };

  const handleIntroComplete = useCallback(() => {
    setIntroDone(true);
    setPose("present_gift");
  }, []);

  const unwrapGiftAndOpenCard = useCallback(() => {
    setGiftOpened(true);
    setCardModalOpen(true);
    setBurstNonce((n) => n + 1);
    setPose("reading_scroll");
    playSparkleChime();
    const text = activeCard.content.voiceCaptions || activeCard.content.messagePlain;
    if (plan.allowsVoiceAndMusic || activeCard.content.voiceUrl) {
      playVoiceOrTts({
        voiceUrl: activeCard.content.voiceUrl,
        textForTts: text,
        onDone: () => setPose("idle"),
      });
    }
  }, [activeCard.content, plan.allowsVoiceAndMusic]);

  const replayVoice = () => {
    setPose("reading_scroll");
    const text = activeCard.content.voiceCaptions || activeCard.content.messagePlain;
    playVoiceOrTts({
      voiceUrl: activeCard.content.voiceUrl,
      textForTts: text,
      onDone: () => setPose("idle"),
    });
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setAudioMuted(next);
    if (!next && plan.allowsVoiceAndMusic) {
      startBackgroundMusic(activeCard.content.musicTrack);
    }
  };

  const shakeGlobe = () => {
    shakeRef.current = 1.6;
    playSparkleChime();
    setPose("laugh");
    setTimeout(() => setPose("idle"), 2000);
  };

  const verifyPw = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    const res = await fetch(`/api/cards/${card.slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pwInput }),
    });
    if (!res.ok) {
      setPwError("Incorrect passcode. Try again.");
      return;
    }
    const json = (await res.json()) as { card: CardRecord };
    setActiveCard(json.card);
    setLockedByPassword(false);
  };

  if (lockedByPassword) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#07060d] p-4 text-white">
        <form
          onSubmit={verifyPw}
          className="w-full max-w-sm rounded-3xl border border-amber-300/30 bg-[#0e0c18] p-6 text-center shadow-2xl"
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-amber-300">Private SantaLive Card</p>
          <h1 className="mt-2 font-serif text-2xl font-bold">Enter Passcode to Unlock</h1>
          <input
            type="password"
            required
            value={pwInput}
            onChange={(e) => setPwInput(e.target.value)}
            placeholder="Passcode"
            className="mt-4 w-full rounded-xl border border-white/15 bg-black/50 px-4 py-3 text-center text-sm text-white focus:border-amber-300 focus:outline-none"
          />
          {pwError && <p className="mt-2 text-xs text-rose-400">{pwError}</p>}
          <button
            type="submit"
            className="mt-4 min-h-11 w-full rounded-full bg-amber-300 text-sm font-bold text-slate-950 hover:bg-amber-200"
          >
            Unlock 3D Card →
          </button>
        </form>
      </main>
    );
  }

  const brandName =
    plan.allowsCustomBranding && activeCard.content.customBrandName
      ? activeCard.content.customBrandName
      : "SantaLive";

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#060b18] text-white">
      {/* 3D Scene or 2D Parallax Fallback */}
      {tier === "fallback2d" ? (
        <FallbackParallaxScene
          theme={activeCard.theme}
          treeLit={treeLit}
          giftOpened={giftOpened}
          media={activeCard.content.media}
          onToggleTree={() => {
            setTreeLit((v) => !v);
            playSparkleChime();
          }}
          onOpenGift={unwrapGiftAndOpenCard}
          onTapSanta={shakeGlobe}
          onSelectPhoto={setPhotoLightbox}
        />
      ) : (
        <RecipientStage3D
          theme={activeCard.theme}
          occasion={activeCard.content.occasion}
          plan={activeCard.plan}
          headline={activeCard.content.title}
          burstNonce={burstNonce}
          tier={tier}
          pose={pose}
          treeLit={treeLit}
          giftOpened={giftOpened}
          media={activeCard.content.media}
          introActive={started && !introDone}
          reducedMotion={reducedMotion}
          shakeRef={shakeRef}
          onIntroComplete={handleIntroComplete}
          onToggleTree={() => {
            setTreeLit((v) => !v);
            playSparkleChime();
          }}
          onOpenGift={unwrapGiftAndOpenCard}
          onTapSanta={() => {
            setPose("laugh");
            playSparkleChime();
            setTimeout(() => setPose("idle"), 2000);
          }}
          onSelectPhoto={setPhotoLightbox}
          onDeclineTier={() => setTier((t) => stepDownTier(t))}
          onFallback2D={() => setTier("fallback2d")}
        />
      )}

      {/* Top Controls (Mute, Brand Watermark, Create Link) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center justify-between p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="pointer-events-auto flex items-center gap-2">
          {plan.watermark ? (
            <Link
              href="/create"
              className="rounded-full border border-white/20 bg-black/55 px-3 py-1.5 text-[11px] font-medium text-white/75 backdrop-blur-md"
            >
              ✦ Made with SantaLive (Free Preview)
            </Link>
          ) : activeCard.plan === "business" ? (
            <span className="rounded-full border border-amber-300/60 bg-gradient-to-r from-amber-400/20 via-yellow-300/15 to-amber-500/20 px-3.5 py-1.5 text-[11px] font-bold tracking-wide text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.28)] backdrop-blur-md">
              👑 Royal VIP · {brandName}
            </span>
          ) : (
            <span className="rounded-full border border-white/15 bg-black/50 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur-md">
              ✦ {brandName}
            </span>
          )}
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          {debugMode && (
            <span className="rounded-full border border-emerald-300/35 bg-black/70 px-2.5 py-1 text-[10px] font-mono text-emerald-200 backdrop-blur-md">
              Tier: {tier} · RM: {reducedMotion ? "on" : "off"}
            </span>
          )}
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Unmute sound" : "Mute sound"}
            className="flex min-h-11 min-w-11 items-center justify-center rounded-full border border-white/15 bg-black/55 px-3 text-xs backdrop-blur-md hover:bg-white/15"
          >
            {muted ? "🔇 Muted" : "🔊 Sound"}
          </button>
        </div>
      </div>

      {/* Preview Banner when Launched from Creator Studio */}
      {previewControls && (
        <div className="pointer-events-auto fixed inset-x-3 top-3 z-40 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2 rounded-full border border-amber-300/50 bg-[#0d0a16]/92 px-3 py-2 shadow-2xl backdrop-blur-xl">
          <button
            type="button"
            onClick={previewControls.onEdit}
            className="rounded-full border border-white/20 px-4 py-1.5 text-xs font-medium text-white hover:bg-white/10"
          >
            ← Back to Edit
          </button>
          <span className="hidden text-[11px] font-medium text-amber-200 sm:inline">Live 3D Preview</span>
          <button
            type="button"
            onClick={previewControls.onApprove}
            className="rounded-full bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 px-4 py-1.5 text-xs font-bold text-slate-950 shadow-md hover:brightness-105"
          >
            ✓ Looks Great — Download PDF / HTML →
          </button>
        </div>
      )}

      {/* Luxury 3D Velvet & Gold Wax-Seal Envelope Gate */}
      {!started && <RoyalEnvelopeGate card={activeCard} onOpen={beginExperience} />}

      {/* Sky Arrival Flight Banner */}
      {started && !introDone && (
        <div className="pointer-events-none fixed inset-x-4 top-16 z-20 flex justify-center">
          <div
            className={`pointer-events-auto flex items-center gap-3 rounded-full px-4 py-2 text-xs shadow-lg backdrop-blur-md ${
              activeCard.plan === "business"
                ? "border border-amber-300/75 bg-gradient-to-r from-amber-500/25 via-black/75 to-amber-500/25 text-amber-100"
                : "border border-amber-300/45 bg-black/65 text-amber-100"
            }`}
          >
            <span>
              {activeCard.plan === "business"
                ? "👑 Royal Guard 6-Reindeer Sleigh descending through the 24K Moon Portal…"
                : "🛷 Santa is flying down from the moonlit sky with your gift…"}
            </span>
            <button
              type="button"
              onClick={handleIntroComplete}
              className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 hover:bg-white/25"
            >
              Skip →
            </button>
          </div>
        </div>
      )}

      {/* Magical Scroll Reveal Overlay */}
      {started && showScroll && (
        <div className="pointer-events-none absolute inset-x-0 top-16 z-20 px-3 sm:top-20">
          <MagicalScrollOverlay
            plan={activeCard.plan}
            content={activeCard.content}
            onReplayVoice={replayVoice}
            onContinue={() => {
              setShowScroll(false);
              setCardModalOpen(true);
            }}
          />
        </div>
      )}

      {/* Click Santa's Gift Prompt right after Landing */}
      {started && introDone && !giftOpened && (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 z-20 flex flex-col items-center gap-2 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={unwrapGiftAndOpenCard}
            className={`pointer-events-auto min-h-14 rounded-full px-6 py-3 text-sm font-extrabold transition ${
              activeCard.plan === "free"
                ? "bg-white text-slate-950 shadow-lg hover:bg-white/90"
                : activeCard.plan === "basic"
                  ? "border border-amber-200/70 bg-amber-200 text-slate-950 shadow-xl hover:bg-amber-100"
                  : activeCard.plan === "business"
                    ? "animate-bounce border-2 border-yellow-100 bg-gradient-to-r from-amber-100 via-yellow-300 to-amber-500 text-slate-950 shadow-[0_0_52px_rgba(251,191,36,0.85)] hover:scale-105"
                    : "animate-bounce border-2 border-amber-100/80 bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 text-slate-950 shadow-[0_0_40px_rgba(251,191,36,0.65)] hover:scale-105"
            }`}
          >
            {activeCard.plan === "free"
              ? "🎁 Open Gift & Read Message"
              : activeCard.plan === "basic"
                ? "🎁 Tap Santa's Gift to Open Card ✧"
                : activeCard.plan === "business"
                  ? "👑 Unwrap Your Royal VIP Gift & Collector's Card ✦"
                  : "🎁 Tap Santa's Glowing Gift & Card to Open Your Message ✦"}
          </button>
          <p className="rounded-full bg-black/55 px-3 py-1 text-[11px] text-amber-100/85 backdrop-blur-md">
            Or click directly on the glowing gift box in 3D
          </p>
        </div>
      )}

      {/* Interactive Bottom Action Bar (after Gift Unwrapped) */}
      {started && giftOpened && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-wrap items-center justify-center gap-2 p-3 pb-[max(0.9rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={() => setCardModalOpen(true)}
            className="pointer-events-auto min-h-11 rounded-full bg-amber-300 px-5 text-xs font-bold text-slate-950 shadow-lg hover:bg-amber-200"
          >
            🎁 Open Card &amp; Event Pass
          </button>
          <button
            type="button"
            onClick={() => setShowScroll((s) => !s)}
            className="pointer-events-auto min-h-11 rounded-full border border-amber-300/40 bg-black/60 px-4 text-xs font-medium text-amber-100 backdrop-blur-md hover:bg-amber-300/20"
          >
            📜 {showScroll ? "Hide Scroll" : "Scroll"}
          </button>
          <button
            type="button"
            onClick={() => {
              setBurstNonce((n) => n + 1);
              playSparkleChime();
            }}
            className="pointer-events-auto min-h-11 rounded-full border border-rose-300/40 bg-black/60 px-4 text-xs font-medium text-rose-100 backdrop-blur-md hover:bg-rose-400/20"
          >
            ✨ Fireworks
          </button>
          <button
            type="button"
            onClick={shakeGlobe}
            className="pointer-events-auto min-h-11 rounded-full border border-white/20 bg-black/60 px-4 text-xs font-medium text-white backdrop-blur-md hover:bg-white/15"
          >
            ❄️ Snow
          </button>
          <button
            type="button"
            onClick={() => {
              setTreeLit((v) => !v);
              playSparkleChime();
            }}
            className="pointer-events-auto min-h-11 rounded-full border border-white/20 bg-black/60 px-4 text-xs font-medium text-white backdrop-blur-md hover:bg-white/15"
          >
            🎄 {treeLit ? "Tree Glow" : "Light Tree"}
          </button>
        </div>
      )}

      {cardModalOpen && (
        <UnifiedCardMasterpieceModal
          slug={activeCard.slug}
          plan={activeCard.plan}
          content={activeCard.content}
          shareUrl={shareUrl}
          onReplayVoice={replayVoice}
          onLaunchFireworks={() => {
            setBurstNonce((n) => n + 1);
            playSparkleChime();
          }}
          onClose={() => setCardModalOpen(false)}
        />
      )}

      {photoLightbox && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          onClick={() => setPhotoLightbox(null)}
        >
          <div className="max-w-sm rounded-3xl border border-amber-300/30 bg-[#0b0a14] p-4 text-center" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoLightbox.url} alt={photoLightbox.caption || "Ornament memory"} className="max-h-[65dvh] w-full rounded-2xl object-contain" />
            {photoLightbox.caption && <p className="mt-2 font-serif text-base text-amber-100">{photoLightbox.caption}</p>}
            <button
              type="button"
              onClick={() => setPhotoLightbox(null)}
              className="mt-3 min-h-10 rounded-full bg-amber-300 px-5 text-xs font-bold text-slate-950"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
