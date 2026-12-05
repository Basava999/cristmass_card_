"use client";

import { motion } from "framer-motion";
import type { CardContent } from "@/lib/types";

export default function MagicalScrollOverlay({
  content,
  onReplayVoice,
  onContinue,
}: {
  content: CardContent;
  onReplayVoice: () => void;
  onContinue: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scaleY: 0.86, y: 18 }}
      animate={{ opacity: 1, scaleY: 1, y: 0 }}
      transition={{ duration: 0.65, ease: "easeOut" }}
      className="pointer-events-auto relative mx-auto w-full max-w-md rounded-[30px] border border-amber-300/55 bg-[radial-gradient(circle_at_top,rgba(251,191,36,0.16),rgba(16,12,8,0.95)_62%)] p-2 text-center shadow-[0_28px_80px_rgba(0,0,0,0.88),0_0_45px_rgba(251,191,36,0.18)] backdrop-blur-xl"
    >
      <div className="relative rounded-[22px] border border-amber-200/30 px-4 py-5 sm:px-6">
        <span className="absolute left-3 top-3 text-[11px] text-amber-300/70" aria-hidden>✦</span>
        <span className="absolute right-3 top-3 text-[11px] text-amber-300/70" aria-hidden>✦</span>

        {/* Decorative embossed scroll rollers & crest */}
        <div className="mx-auto mb-2 h-2 w-28 rounded-full bg-gradient-to-r from-amber-700 via-amber-200 to-amber-700 shadow-[0_0_14px_rgba(251,191,36,0.45)]" />
        <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-amber-300/90">
          Royal Keepsake · For {content.recipientName}
        </p>
        <h2 className="mt-1.5 font-serif text-2xl font-bold text-white drop-shadow-[0_2px_10px_rgba(251,191,36,0.28)] sm:text-3xl">
          {content.title}
        </h2>

        {/* Sanitized rich-text sender greeting */}
        <div
          className="mt-3 font-serif text-base leading-relaxed text-amber-50/95 sm:text-lg [&_b]:text-amber-200 [&_i]:text-rose-200 [&_mark]:rounded [&_mark]:bg-amber-300/25 [&_mark]:px-1.5 [&_mark]:text-amber-100"
          dangerouslySetInnerHTML={{ __html: content.messageHtml }}
        />

        {/* Voice / TTS Captions for Accessibility */}
        {content.voiceCaptions && (
          <p className="mt-3 rounded-xl border border-amber-300/20 bg-black/45 px-3 py-2 text-[11px] italic text-white/80">
            Captions: &ldquo;{content.voiceCaptions}&rdquo;
          </p>
        )}

        <p className="mt-3 font-serif text-sm italic text-amber-200">— {content.senderName}</p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={onReplayVoice}
            className="min-h-11 rounded-full border border-amber-300/45 bg-amber-300/15 px-4 text-xs font-medium text-amber-100 transition hover:bg-amber-300/25"
          >
            🔊 Replay Santa&apos;s Voice
          </button>
          <button
            type="button"
            onClick={onContinue}
            className="min-h-11 rounded-full bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 px-5 text-xs font-bold text-slate-950 shadow-lg transition hover:brightness-105"
          >
            Details, Gift &amp; RSVP →
          </button>
        </div>
        <div className="mx-auto mt-3.5 h-1.5 w-24 rounded-full bg-gradient-to-r from-amber-700 via-amber-200 to-amber-700" />
      </div>
    </motion.div>
  );
}
