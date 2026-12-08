"use client";

import Link from "next/link";
import { useState } from "react";
import { downloadClickableCardPdf, downloadLuxuryPosterPng } from "@/lib/card-export-kit";
import type { AnalyticsEventRecord, CardRecord, ReplyRecord, RsvpRecord } from "@/lib/types";
import StoryVideoExporter from "./StoryVideoExporter";

export default function CardInsightsClient({
  initialCard,
  rsvps,
  replies,
  analytics,
}: {
  initialCard: CardRecord;
  rsvps: RsvpRecord[];
  replies: ReplyRecord[];
  analytics: AnalyticsEventRecord[];
}) {
  const [card, setCard] = useState(initialCard);
  const [title, setTitle] = useState(initialCard.content.title);
  const [messageText, setMessageText] = useState(initialCard.content.messagePlain);
  const [venueName, setVenueName] = useState(initialCard.content.venueName || "");
  const [addressText, setAddressText] = useState(initialCard.content.addressText || "");
  const [dressCode, setDressCode] = useState(initialCard.content.dressCode || "");
  const [rsvpEnabled, setRsvpEnabled] = useState(initialCard.content.rsvpEnabled);
  const [saving, setSaving] = useState(false);
  const [exportBusy, setExportBusy] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  const yesCount = rsvps.filter((r) => r.status === "yes").reduce((sum, r) => sum + r.attendeeCount, 0);
  const maybeCount = rsvps.filter((r) => r.status === "maybe").length;
  const noCount = rsvps.filter((r) => r.status === "no").length;

  const saveEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveMsg("");
    try {
      const res = await fetch(`/api/cards/${card.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          messageHtml: messageText,
          venueName,
          addressText,
          dressCode,
          rsvpEnabled,
        }),
      });
      const json = (await res.json()) as { card?: CardRecord; error?: string };
      if (!res.ok || !json.card) {
        setSaveMsg(json.error || "Could not save edits.");
        return;
      }
      setCard(json.card);
      setSaveMsg("Live card updated! Guests see your changes immediately.");
    } catch {
      setSaveMsg("Network error saving card.");
    } finally {
      setSaving(false);
    }
  };

  const exportCsv = () => {
    const header = "Guest Name,Status,Guests,Note,Submitted At\n";
    const rows = rsvps
      .map((r) =>
        [
          `"${r.guestName.replace(/"/g, '""')}"`,
          r.status,
          r.attendeeCount,
          `"${r.note.replace(/"/g, '""')}"`,
          r.createdAt,
        ].join(",")
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `santalive-${card.slug}-rsvps.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const tierSummary = analytics.reduce<Record<string, number>>((acc, ev) => {
    const k = ev.qualityTier || "auto";
    acc[k] = (acc[k] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-[#060914] text-white">
      <header className="border-b border-white/10 bg-black/35 px-4 py-4 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/dashboard" className="text-xs text-amber-300 hover:underline">
              ← Back to Dashboard
            </Link>
            <h1 className="font-serif text-2xl font-bold">{card.content.title}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              disabled={exportBusy}
              onClick={async () => {
                setExportBusy(true);
                try {
                  await downloadClickableCardPdf(
                    { ...card.content, plan: card.plan },
                    `${window.location.origin}/c/${card.slug}`,
                    card.slug
                  );
                } finally {
                  setExportBusy(false);
                }
              }}
              className="rounded-full border border-amber-300/45 bg-amber-300/15 px-3.5 py-2 font-semibold text-amber-100 hover:bg-amber-300/25 disabled:opacity-60"
            >
              📄 Clickable PDF
            </button>
            <a
              href={`/api/cards/${card.slug}/export-html`}
              className="rounded-full border border-indigo-300/45 bg-indigo-500/20 px-3.5 py-2 font-semibold text-indigo-100 hover:bg-indigo-500/30"
            >
              ✨ Live 3D .html
            </a>
            <button
              type="button"
              disabled={exportBusy}
              onClick={async () => {
                setExportBusy(true);
                try {
                  await downloadLuxuryPosterPng(
                    { ...card.content, plan: card.plan },
                    `${window.location.origin}/c/${card.slug}`,
                    card.slug
                  );
                } finally {
                  setExportBusy(false);
                }
              }}
              className="rounded-full border border-white/20 px-3.5 py-2 font-medium text-white hover:bg-white/10"
            >
              🖼️ Poster PNG
            </button>
            <Link
              href={`/c/${card.slug}`}
              target="_blank"
              className="rounded-full bg-amber-300 px-4 py-2 font-bold text-slate-950"
            >
              Open Live Card ↗
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {/* KPI Strip */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
            <p className="text-[11px] uppercase tracking-wider text-white/55">Total Opens</p>
            <p className="mt-1 font-serif text-3xl font-bold text-amber-200">{card.viewsCount}</p>
          </div>
          <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4">
            <p className="text-[11px] uppercase tracking-wider text-emerald-200">Attending (Yes)</p>
            <p className="mt-1 font-serif text-3xl font-bold text-white">{yesCount}</p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
            <p className="text-[11px] uppercase tracking-wider text-white/55">Maybe / No</p>
            <p className="mt-1 font-serif text-3xl font-bold text-white">
              {maybeCount} / {noCount}
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
            <p className="text-[11px] uppercase tracking-wider text-white/55">Reply Wishes</p>
            <p className="mt-1 font-serif text-3xl font-bold text-rose-200">{replies.length}</p>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-12">
          {/* Inline Card Editor */}
          <form onSubmit={saveEdits} className="space-y-4 rounded-3xl border border-white/15 bg-white/[0.04] p-5 lg:col-span-6">
            <h2 className="font-serif text-xl font-bold">Edit Live Card</h2>
            <label className="block space-y-1 text-xs">
              <span className="text-white/60">Card Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-white"
              />
            </label>
            <label className="block space-y-1 text-xs">
              <span className="text-white/60">Message (Santa Scroll)</span>
              <textarea
                rows={4}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-white"
              />
            </label>
            <div className="grid gap-2 sm:grid-cols-2 text-xs">
              <label className="space-y-1">
                <span className="text-white/60">Venue Name</span>
                <input
                  type="text"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-white"
                />
              </label>
              <label className="space-y-1">
                <span className="text-white/60">Dress Code</span>
                <input
                  type="text"
                  value={dressCode}
                  onChange={(e) => setDressCode(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-white"
                />
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="text-white/60">Address</span>
              <input
                type="text"
                value={addressText}
                onChange={(e) => setAddressText(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/45 px-3 py-2 text-white"
              />
            </label>
            <label className="flex items-center gap-2 text-xs text-white/80">
              <input type="checkbox" checked={rsvpEnabled} onChange={(e) => setRsvpEnabled(e.target.checked)} />
              Accepting Guest RSVPs
            </label>
            {saveMsg && <p className="text-xs text-emerald-300">{saveMsg}</p>}
            <button
              type="submit"
              disabled={saving}
              className="rounded-full bg-amber-300 px-5 py-2.5 text-xs font-bold text-slate-950"
            >
              {saving ? "Saving…" : "Save Live Changes"}
            </button>
          </form>

          {/* 9:16 Story Video Exporter */}
          <div className="lg:col-span-6">
            <StoryVideoExporter card={card} />
          </div>
        </section>

        {/* RSVPs & Replies */}
        <section className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3 rounded-3xl border border-white/15 bg-white/[0.04] p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold">Guest RSVPs ({rsvps.length})</h2>
              <button
                type="button"
                onClick={exportCsv}
                className="rounded-full border border-white/20 px-3 py-1.5 text-xs hover:bg-white/10"
              >
                Export CSV ↓
              </button>
            </div>
            {rsvps.length === 0 ? (
              <p className="text-xs text-white/55">No RSVPs submitted yet.</p>
            ) : (
              <div className="space-y-2">
                {rsvps.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-white/10 bg-black/35 p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{r.guestName}</span>
                      <span className="rounded-full bg-amber-300/15 px-2.5 py-0.5 uppercase text-amber-200">
                        {r.status} · {r.attendeeCount}
                      </span>
                    </div>
                    {r.note && <p className="mt-1 text-white/70">{r.note}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-3xl border border-white/15 bg-white/[0.04] p-5">
            <h2 className="font-serif text-xl font-bold">Reply Wishes ({replies.length})</h2>
            {replies.length === 0 ? (
              <p className="text-xs text-white/55">No guest reply wishes yet.</p>
            ) : (
              <div className="space-y-2">
                {replies.map((rep) => (
                  <div key={rep.id} className="rounded-2xl border border-white/10 bg-black/35 p-3 text-xs">
                    <p className="font-semibold text-amber-200">{rep.guestName}</p>
                    <p className="mt-1 text-white/80">{rep.message}</p>
                  </div>
                ))}
              </div>
            )}

            {Object.keys(tierSummary).length > 0 && (
              <div className="pt-2 text-[11px] text-white/60">
                Quality Telemetry:{" "}
                {Object.entries(tierSummary)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(" · ")}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
