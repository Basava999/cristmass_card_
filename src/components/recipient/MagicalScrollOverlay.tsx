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
      className="pointer-events-auto relative mx-auto w-full max-w-md rounded-3xl border border-amber-300/45 bg-gradient-to-b from-[#1a130b]/92 via-[#120d08]/94 to-[#0a0806]/96 p-5 text-center shadow-[0_24px_70px_rgba(0,0,0,0.85)] backdrop-blur-xl sm:p-6"
    >
      {/* Decorative scroll rollers */}
      <div className="mx-auto mb-3 h-2 w-24 rounded-full bg-gradient-to-r from-amber-600 via-amber-200 to-amber-600" />
      <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-amber-300/85">
        For {content.recipientName}
      </p>
      <h2 className="mt-1 font-serif text-2xl font-bold text-white sm:text-3xl">{content.title}</h2>

      {/* Sanitized rich-text sender greeting */}
      <div
        className="mt-3 font-serif text-base leading-relaxed text-amber-50/95 sm:text-lg [&_b]:text-amber-200 [&_i]:text-rose-200 [&_mark]:rounded [&_mark]:bg-amber-300/25 [&_mark]:px-1.5 [&_mark]:text-amber-100"
        dangerouslySetInnerHTML={{ __html: content.messageHtml }}
      />

      {/* Voice / TTS Captions for Accessibility */}
      {content.voiceCaptions && (
        <p className="mt-3 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-[11px] italic text-white/75">
          Captions: &ldquo;{content.voiceCaptions}&rdquo;
        </p>
      )}

      <p className="mt-3 font-serif text-sm italic text-amber-200">— {content.senderName}</p>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={onReplayVoice}
          className="min-h-11 rounded-full border border-amber-300/40 bg-amber-300/15 px-4 text-xs font-medium text-amber-100 transition hover:bg-amber-300/25"
        >
          🔊 Replay Santa&apos;s Voice
        </button>
        <button
          type="button"
          onClick={onContinue}
          className="min-h-11 rounded-full bg-amber-300 px-5 text-xs font-semibold text-slate-950 transition hover:bg-amber-200"
        >
          Details, Gift &amp; RSVP →
        </button>
      </div>
      <div className="mx-auto mt-3 h-1.5 w-20 rounded-full bg-gradient-to-r from-amber-600 via-amber-200 to-amber-600" />
    </motion.div>
  );
}
