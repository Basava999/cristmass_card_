"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import type { CardContent } from "@/lib/types";

export default function EventRsvpDrawer({
  slug,
  content,
  shareUrl,
  onClose,
}: {
  slug: string;
  content: CardContent;
  shareUrl: string;
  onClose: () => void;
}) {
  const qrRef = useRef<HTMLCanvasElement>(null);

  const [rsvpName, setRsvpName] = useState("");
  const [rsvpStatus, setRsvpStatus] = useState<"yes" | "maybe" | "no">("yes");
  const [attendees, setAttendees] = useState(1);
  const [rsvpSent, setRsvpSent] = useState<string | null>(null);

  const [replyName, setReplyName] = useState("");
  const [replyMsg, setReplyMsg] = useState("");
  const [replySent, setReplySent] = useState(false);

  const [reported, setReported] = useState(false);

  useEffect(() => {
    if (!qrRef.current || !shareUrl) return;
    QRCode.toCanvas(qrRef.current, shareUrl, {
      width: 140,
      margin: 1,
      color: { dark: "#090d1a", light: "#fffcf2" },
    }).catch(() => {});
  }, [shareUrl]);

  const mapsUrl =
    content.lat != null && content.lng != null
      ? `https://www.google.com/maps/search/?api=1&query=${content.lat},${content.lng}`
      : content.addressText
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(content.addressText)}`
        : null;

  const submitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/cards/${slug}/rsvp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ guestName: rsvpName, status: rsvpStatus, attendeeCount: attendees }),
    });
    if (res.ok) {
      setRsvpSent(`RSVP recorded for ${rsvpName} (${rsvpStatus.toUpperCase()})!`);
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
      body: JSON.stringify({ reason: "User flagged via recipient menu" }),
    });
    setReported(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Event details, RSVP and reply wish"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-amber-300/30 bg-[#0b0a14] p-6 text-white shadow-2xl sm:rounded-3xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-lg hover:bg-white/20"
        >
          ×
        </button>

        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-amber-300">Celebration Details</p>
        <h2 className="mt-1 font-serif text-2xl font-bold text-white">{content.title}</h2>

        {/* Event Info + Map + QR */}
        {(content.eventDateTime || content.venueName || content.addressText) && (
          <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-white/12 bg-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1 text-xs text-white/80">
              {content.eventDateTime && (
                <p>
                  <strong className="text-amber-200">When:</strong> {content.eventDateTime.replace("T", " · ")}
                </p>
              )}
              {content.venueName && (
                <p>
                  <strong className="text-amber-200">Where:</strong> {content.venueName}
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
                  className="mt-2 inline-flex min-h-10 items-center rounded-full bg-amber-300 px-4 text-xs font-semibold text-slate-950 hover:bg-amber-200"
                >
                  Open in Google Maps ↗
                </a>
              )}
            </div>
            <div className="shrink-0 self-center rounded-xl border border-amber-300/40 bg-[#fffcf2] p-1.5">
              <canvas ref={qrRef} className="h-24 w-24" aria-label="QR Code for this card" />
            </div>
          </div>
        )}

        {/* RSVP Form */}
        {content.rsvpEnabled && (
          <div className="mt-5 rounded-2xl border border-white/12 bg-white/5 p-4">
            <h3 className="font-serif text-lg font-semibold text-white">Will You Join Us? (RSVP)</h3>
            {rsvpSent ? (
              <p className="mt-2 text-xs text-emerald-300">✦ {rsvpSent}</p>
            ) : (
              <form onSubmit={submitRsvp} className="mt-3 space-y-2.5">
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={rsvpName}
                  onChange={(e) => setRsvpName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-xs text-white focus:border-amber-300 focus:outline-none"
                />
                <div className="grid grid-cols-3 gap-2">
                  {(["yes", "maybe", "no"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setRsvpStatus(st)}
                      className={`min-h-10 rounded-xl border text-xs font-semibold uppercase ${
                        rsvpStatus === st
                          ? "border-amber-300 bg-amber-300/20 text-amber-100"
                          : "border-white/15 bg-black/30 text-white/70"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                {rsvpStatus !== "no" && (
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={attendees}
                    onChange={(e) => setAttendees(parseInt(e.target.value, 10) || 1)}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                    aria-label="Number of attendees"
                  />
                )}
                <button
                  type="submit"
                  className="min-h-11 w-full rounded-full bg-amber-300 text-xs font-bold text-slate-950 hover:bg-amber-200"
                >
                  Confirm RSVP
                </button>
              </form>
            )}
          </div>
        )}

        {/* Send a Reply Wish */}
        <div className="mt-4 rounded-2xl border border-white/12 bg-white/5 p-4">
          <h3 className="font-serif text-lg font-semibold text-white">Send a Reply Wish to {content.senderName}</h3>
          {replySent ? (
            <p className="mt-2 text-xs text-emerald-300">✦ Your reply wish was delivered to {content.senderName}&apos;s dashboard!</p>
          ) : (
            <form onSubmit={submitReply} className="mt-2.5 space-y-2.5">
              <input
                type="text"
                required
                maxLength={40}
                value={replyName}
                onChange={(e) => setReplyName(e.target.value)}
                placeholder="Your Name"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-xs text-white focus:border-amber-300 focus:outline-none"
              />
              <textarea
                rows={2}
                required
                maxLength={240}
                value={replyMsg}
                onChange={(e) => setReplyMsg(e.target.value)}
                placeholder="Write a warm holiday reply…"
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white focus:border-amber-300 focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-11 w-full rounded-full border border-amber-300/50 bg-amber-300/15 text-xs font-semibold text-amber-100 hover:bg-amber-300/25"
              >
                Send Reply Wish ✦
              </button>
            </form>
          )}
        </div>

        {/* Viral CTA + Safety Report */}
        <div className="mt-5 flex flex-col items-center gap-3 border-t border-white/10 pt-4 text-center">
          <Link
            href="/create"
            className="min-h-11 w-full rounded-full bg-gradient-to-r from-rose-500 to-amber-400 py-3 text-center text-xs font-bold text-slate-950 shadow-lg"
          >
            Create Your Own 3D Santa Card Free →
          </Link>
          <button
            type="button"
            onClick={reportAbuse}
            disabled={reported}
            className="text-[11px] text-white/45 underline hover:text-white/75"
          >
            {reported ? "Report submitted for moderation review" : "Report inappropriate content"}
          </button>
        </div>
      </div>
    </div>
  );
}
