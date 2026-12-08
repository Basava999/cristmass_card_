"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { playSparkleChime, startBackgroundMusic, stopBackgroundMusic } from "@/lib/audio-engine";
import { OCCASIONS, SCENE_THEMES } from "@/lib/themes";
import type { CardContent, CardRecord, MediaAssetItem, MusicTrackId, OccasionId, PlanConfig, PlanId, SurpriseMode, ThemeId } from "@/lib/types";
import LocationPicker from "./LocationPicker";
import PublishCheckoutModal from "./PublishCheckoutModal";

const RecipientStage3D = dynamic(() => import("../three/RecipientStage3D"), {
  ssr: false,
  loading: () => <div className="flex h-full w-full items-center justify-center bg-[#060b18] text-xs text-white/60">Loading 3D preview…</div>,
});
const RecipientExperience = dynamic(() => import("../recipient/RecipientExperience"), {
  ssr: false,
  loading: () => <div className="flex h-full w-full items-center justify-center bg-[#060b18] text-sm text-amber-200">Preparing full 3D Royal Envelope…</div>,
});

const MUSIC_OPTIONS: { id: MusicTrackId; label: string }[] = [
  { id: "jingle-joy", label: "Jingle Joy Bells" },
  { id: "wish-magic", label: "Merry Wish Chimes" },
  { id: "silent-starlight", label: "Silent Starlight" },
  { id: "fireside-cocoa", label: "Fireside Cocoa" },
  { id: "golden-waltz", label: "Golden Luxe Waltz" },
];

export default function CreatorStudio({
  plans,
  initialPlan = "premium",
  initialOccasion = "christmas_party",
}: {
  plans: Record<PlanId, PlanConfig>;
  initialPlan?: PlanId;
  initialOccasion?: OccasionId;
}) {
  const occMeta = OCCASIONS.find((o) => o.id === initialOccasion) || OCCASIONS[0];

  const [content, setContent] = useState<CardContent>({
    occasion: occMeta.id,
    theme: occMeta.defaultTheme,
    title: occMeta.defaultTitle,
    messageHtml: occMeta.defaultMessageHtml,
    messagePlain: occMeta.defaultMessageHtml.replace(/<[^>]*>/g, ""),
    senderName: "Aarav & Diya",
    recipientName: "Rhea & Family",
    eventDateTime: "2026-12-24T20:00",
    timezone: "Asia/Kolkata",
    venueName: "Indiranagar Rooftop",
    addressText: "100 Feet Road, Indiranagar, Bengaluru",
    lat: 12.9716,
    lng: 77.5946,
    dressCode: occMeta.defaultDressCode,
    rsvpEnabled: true,
    musicTrack: "jingle-joy",
    voiceCaptions: "",
    media: [],
    surpriseMode: "tap",
    gift: {
      enabled: false,
      mode: "upi_gift",
      upiId: "",
      payeeName: "",
      amountInr: 501,
      voucherNote: "A warm holiday treat from Santa!",
    },
  });

  const [mobileTab, setMobileTab] = useState<"edit" | "preview">("edit");
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3 | 4>(1);
  const [previewPlan, setPreviewPlan] = useState<PlanId>(initialPlan);
  const [arrivalIntro, setArrivalIntro] = useState(false);
  const [stageKey, setStageKey] = useState(0);
  const [burstNonce, setBurstNonce] = useState(0);
  const [password, setPassword] = useState("");
  const [aiTone, setAiTone] = useState<"funny" | "emotional" | "formal" | "magical">("magical");
  const [aiLang, setAiLang] = useState<"English" | "Hindi" | "Kannada" | "Tamil" | "Telugu">("English");
  const [aiLoading, setAiLoading] = useState(false);
  const [recording, setRecording] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);

  const [treeLit, setTreeLit] = useState(true);
  const [giftOpened, setGiftOpened] = useState(false);
  const shakeRef = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const updatePlainAndHtml = (raw: string) => {
    const plain = raw.replace(/<[^>]*>/g, "");
    setContent((prev) => ({ ...prev, messageHtml: raw, messagePlain: plain }));
  };

  const applyRichWrap = (tag: "b" | "i" | "mark") => {
    const snippet =
      tag === "b" ? " <b>bold text</b>" : tag === "i" ? " <i>italic text</i>" : " <mark>highlighted</mark>";
    updatePlainAndHtml(`${content.messageHtml}${snippet}`);
  };

  const generateAiMessage = async () => {
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          occasion: content.occasion,
          tone: aiTone,
          language: aiLang,
          recipientName: content.recipientName,
          senderName: content.senderName,
        }),
      });
      const json = (await res.json()) as { message?: string };
      if (json.message) updatePlainAndHtml(json.message);
    } finally {
      setAiLoading(false);
    }
  };

  const uploadFile = async (file: File, kind: "photo" | "video" | "voice" | "logo") => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("kind", kind);
      const res = await fetch("/api/upload", { method: "POST", body: form });
      if (!res.ok) return null;
      return (await res.json()) as { id: string; url: string };
    } finally {
      setUploading(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 5 - content.media.length);
    for (const f of files) {
      const kind = f.type.startsWith("video/") ? "video" : "photo";
      const uploaded = await uploadFile(f, kind);
      if (uploaded) {
        const item: MediaAssetItem = { id: uploaded.id, kind, url: uploaded.url, caption: f.name.slice(0, 32) };
        setContent((prev) => ({ ...prev, media: [...prev.media, item].slice(0, 5) }));
      }
    }
  };

  const toggleVoiceRecord = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const file = new File([blob], "santa-voice.webm", { type: "audio/webm" });
        const up = await uploadFile(file, "voice");
        if (up) setContent((prev) => ({ ...prev, voiceUrl: up.url }));
      };
      recorderRef.current = rec;
      rec.start();
      setRecording(true);
      setTimeout(() => {
        if (rec.state === "recording") {
          rec.stop();
          setRecording(false);
        }
      }, 30_000);
    } catch {
      setRecording(false);
    }
  };

  const previewUrl = useMemo(() => {
    if (typeof window === "undefined") return "https://santalive.app/c/preview";
    return `${window.location.origin}/c/snowy-party`;
  }, []);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#07060d] text-white lg:h-[100dvh] lg:overflow-hidden">
      {/* Studio Header */}
      <header className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#0b0a14] px-4 py-3">
        <div className="flex items-center gap-3">
          <Link href="/" className="font-serif text-xl font-bold text-white">
            <span className="text-amber-300" aria-hidden>
              ✦{" "}
            </span>
            SantaLive Studio
          </Link>
          <span className="hidden rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] text-emerald-200 sm:inline-block">
            Free Live Preview · No Login Needed
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-full border border-white/15 bg-black/40 p-0.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileTab("edit")}
              className={`rounded-full px-3 py-1 text-xs font-medium ${mobileTab === "edit" ? "bg-amber-300 text-slate-950" : "text-white/75"}`}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => setMobileTab("preview")}
              className={`rounded-full px-3 py-1 text-xs font-medium ${mobileTab === "preview" ? "bg-amber-300 text-slate-950" : "text-white/75"}`}
            >
              3D Preview
            </button>
          </div>
          <button
            type="button"
            onClick={() => setFullPreviewOpen(true)}
            className="rounded-full border border-amber-300/60 bg-amber-300/15 px-3.5 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-300/25"
          >
            Preview Full 3D ✦
          </button>
          <button
            type="button"
            onClick={() => setPublishOpen(true)}
            className="rounded-full bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg hover:brightness-105"
          >
            Approve &amp; Get PDF/HTML →
          </button>
        </div>
      </header>

      {/* Split Editor + Real-Time 3D Preview */}
      <div className="grid flex-1 lg:grid-cols-12 lg:overflow-hidden">
        {/* Left Guided 4-Step Wizard Panel */}
        <section className={`flex flex-col justify-between overflow-y-auto border-white/10 p-4 sm:p-6 lg:col-span-5 lg:border-r ${mobileTab === "preview" ? "hidden lg:flex" : "flex"}`}>
          <div className="space-y-5">
            {/* Step Progress Tabs */}
            <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-white/12 bg-black/40 p-1.5">
              {[
                { id: 1 as const, label: "1. Theme" },
                { id: 2 as const, label: "2. Wish" },
                { id: 3 as const, label: "3. Map & Media" },
                { id: 4 as const, label: "4. Preview & PDF" },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setWizardStep(st.id)}
                  className={`rounded-xl py-2 text-[11px] font-semibold transition ${
                    wizardStep === st.id
                      ? "bg-amber-300 text-slate-950 shadow"
                      : "text-white/70 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

          {/* 1. Occasion & Scene Theme */}
          {wizardStep === 1 && (
          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-white">1. Choose Occasion &amp; 3D World</h2>
            <select
              value={content.occasion}
              onChange={(e) => {
                const occ = e.target.value as OccasionId;
                const found = OCCASIONS.find((o) => o.id === occ);
                setContent((prev) => ({
                  ...prev,
                  occasion: occ,
                  theme: found?.defaultTheme || prev.theme,
                  title: found?.defaultTitle || prev.title,
                  messageHtml: found?.defaultMessageHtml || prev.messageHtml,
                  messagePlain: (found?.defaultMessageHtml || prev.messageHtml).replace(/<[^>]*>/g, ""),
                  dressCode: found?.defaultDressCode || prev.dressCode,
                }));
              }}
              className="w-full rounded-xl border border-white/15 bg-[#12101d] px-3.5 py-2.5 text-xs text-white"
            >
              {OCCASIONS.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(Object.keys(SCENE_THEMES) as ThemeId[]).map((tid) => {
                const tm = SCENE_THEMES[tid];
                const active = content.theme === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setContent((prev) => ({ ...prev, theme: tid }))}
                    className={`rounded-2xl border p-2.5 text-left transition ${
                      active ? "border-amber-300 bg-amber-300/15" : "border-white/12 bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <p className="text-xs font-semibold text-white">{tm.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-[10px] text-white/60">{tm.subtitle}</p>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setWizardStep(2)}
              className="w-full rounded-full bg-amber-300/20 border border-amber-300/45 py-2.5 text-xs font-semibold text-amber-100 hover:bg-amber-300/30"
            >
              Next: Add Names &amp; Personal Wish →
            </button>
          </div>
          )}

          {/* 2. Names, Title & Rich Text Message + AI Writer */}
          {wizardStep === 2 && (
          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-white">2. Personal Message &amp; AI Writer</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={content.recipientName}
                onChange={(e) => setContent((p) => ({ ...p, recipientName: e.target.value }))}
                placeholder="Recipient name"
                className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={content.senderName}
                onChange={(e) => setContent((p) => ({ ...p, senderName: e.target.value }))}
                placeholder="Your name (sender)"
                className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
              />
            </div>
            <input
              type="text"
              value={content.title}
              onChange={(e) => setContent((p) => ({ ...p, title: e.target.value }))}
              placeholder="Card title"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-xs font-semibold text-white"
            />

            {/* Rich text formatting toolbar */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" onClick={() => applyRichWrap("b")} className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold">
                B
              </button>
              <button type="button" onClick={() => applyRichWrap("i")} className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] italic">
                I
              </button>
              <button type="button" onClick={() => applyRichWrap("mark")} className="rounded-lg border border-amber-300/35 bg-amber-300/15 px-2.5 py-1 text-[11px] text-amber-200">
                Highlight
              </button>
              <div className="ml-auto flex items-center gap-1.5">
                <select
                  value={aiTone}
                  onChange={(e) => setAiTone(e.target.value as typeof aiTone)}
                  className="rounded-lg border border-white/15 bg-[#12101d] px-2 py-1 text-[11px]"
                >
                  <option value="magical">Magical</option>
                  <option value="funny">Funny</option>
                  <option value="emotional">Emotional</option>
                  <option value="formal">Formal</option>
                </select>
                <select
                  value={aiLang}
                  onChange={(e) => setAiLang(e.target.value as typeof aiLang)}
                  className="rounded-lg border border-white/15 bg-[#12101d] px-2 py-1 text-[11px]"
                >
                  <option>English</option>
                  <option>Hindi</option>
                  <option>Kannada</option>
                  <option>Tamil</option>
                  <option>Telugu</option>
                </select>
                <button
                  type="button"
                  onClick={generateAiMessage}
                  disabled={aiLoading}
                  className="rounded-full bg-amber-300 px-3 py-1 text-[11px] font-semibold text-slate-950"
                >
                  {aiLoading ? "…" : "✦ AI Write"}
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={content.messageHtml}
              onChange={(e) => updatePlainAndHtml(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-black/40 p-3 text-xs leading-relaxed text-white"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setWizardStep(1)}
                className="flex-1 rounded-full border border-white/15 py-2.5 text-xs text-white/80 hover:bg-white/10"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setWizardStep(3)}
                className="flex-[2] rounded-full bg-amber-300/20 border border-amber-300/45 py-2.5 text-xs font-semibold text-amber-100 hover:bg-amber-300/30"
              >
                Next: Music, Venue &amp; Gift →
              </button>
            </div>
          </div>
          )}

          {/* 3 & 4. Music, 30s Voice Note, Map, Surprise & Gift */}
          {wizardStep === 3 && (
          <>
          <div className="space-y-3">
            <h2 className="font-serif text-xl font-bold text-white">3. Music, Santa Voice &amp; Ornaments</h2>
            <div className="flex items-center gap-2">
              <select
                value={content.musicTrack}
                onChange={(e) => setContent((p) => ({ ...p, musicTrack: e.target.value as MusicTrackId }))}
                className="flex-1 rounded-xl border border-white/15 bg-[#12101d] px-3 py-2 text-xs text-white"
              >
                {MUSIC_OPTIONS.map((m) => (
                  <option key={m.id} value={m.id}>
                    ♪ {m.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  if (musicPlaying) {
                    stopBackgroundMusic();
                    setMusicPlaying(false);
                  } else {
                    startBackgroundMusic(content.musicTrack);
                    setMusicPlaying(true);
                  }
                }}
                className="rounded-xl border border-amber-300/40 bg-amber-300/15 px-3 py-2 text-xs text-amber-100"
              >
                {musicPlaying ? "Stop" : "Preview ♪"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleVoiceRecord}
                className={`rounded-full px-4 py-2 text-xs font-semibold ${
                  recording ? "bg-rose-500 text-white" : "border border-white/20 bg-white/5 text-white hover:bg-white/10"
                }`}
              >
                {recording ? "■ Stop Recording (Max 30s)" : "🎙 Record Voice Note (Santa Reads)"}
              </button>
              {content.voiceUrl && <span className="text-[11px] text-emerald-300">✓ Voice attached</span>}
            </div>

            <input
              type="text"
              value={content.voiceCaptions || ""}
              onChange={(e) => setContent((p) => ({ ...p, voiceCaptions: e.target.value }))}
              placeholder="Voice/TTS caption text (for accessibility & Santa lip-sync)"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
            />

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-white/60">
                Upload Photos / Videos as 3D Tree Ornaments ({content.media.length}/5)
              </label>
              <input
                type="file"
                accept="image/*,video/mp4,video/webm"
                multiple
                onChange={handlePhotoUpload}
                className="mt-1.5 block w-full text-xs text-white/75 file:mr-3 file:rounded-full file:border-0 file:bg-amber-300 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-950"
              />
              {uploading && <p className="mt-1 text-[11px] text-amber-200">Uploading asset…</p>}
            </div>
          </div>

          {/* 4. Event Details, Location & Surprise Reveal */}
          <div className="space-y-3 border-t border-white/10 pt-4">
            <h2 className="font-serif text-xl font-bold text-white">4. Event, Map, Surprise &amp; Gift</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="datetime-local"
                value={content.eventDateTime || ""}
                onChange={(e) => setContent((p) => ({ ...p, eventDateTime: e.target.value }))}
                className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
              />
              <input
                type="text"
                value={content.dressCode || ""}
                onChange={(e) => setContent((p) => ({ ...p, dressCode: e.target.value }))}
                placeholder="Dress code (e.g. Crimson & Gold)"
                className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
              />
            </div>

            <LocationPicker
              venueName={content.venueName || ""}
              addressText={content.addressText || ""}
              lat={content.lat}
              lng={content.lng}
              previewUrl={previewUrl}
              onChange={(patch) => setContent((p) => ({ ...p, ...patch }))}
            />

            <div className="grid gap-2.5 sm:grid-cols-2">
              <select
                value={content.surpriseMode}
                onChange={(e) => setContent((p) => ({ ...p, surpriseMode: e.target.value as SurpriseMode }))}
                className="rounded-xl border border-white/15 bg-[#12101d] px-3 py-2 text-xs text-white"
              >
                <option value="tap">Surprise: Tap Gift Box</option>
                <option value="shake">Surprise: Shake Snow-Globe</option>
                <option value="scratch">Surprise: Scratch Gold Foil</option>
                <option value="none">Surprise: None</option>
              </select>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Optional passcode lock"
                className="rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
              />
            </div>

            <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs">
              <span>Enable Guest RSVP &amp; Reply Wishes</span>
              <input
                type="checkbox"
                checked={content.rsvpEnabled}
                onChange={(e) => setContent((p) => ({ ...p, rsvpEnabled: e.target.checked }))}
                className="h-4 w-4 accent-amber-300"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs">
              <span>Include Santa&apos;s Gift Box (UPI / Gift Link)</span>
              <input
                type="checkbox"
                checked={content.gift.enabled}
                onChange={(e) => setContent((p) => ({ ...p, gift: { ...p.gift, enabled: e.target.checked } }))}
                className="h-4 w-4 accent-amber-300"
              />
            </label>

            {content.gift.enabled && (
              <div className="grid gap-2 rounded-xl border border-amber-300/25 bg-amber-300/5 p-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={content.gift.upiId || ""}
                  onChange={(e) => setContent((p) => ({ ...p, gift: { ...p.gift, upiId: e.target.value } }))}
                  placeholder="UPI ID (e.g. name@okaxis)"
                  className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-2 text-xs"
                />
                <input
                  type="number"
                  value={content.gift.amountInr || 0}
                  onChange={(e) => setContent((p) => ({ ...p, gift: { ...p.gift, amountInr: parseInt(e.target.value, 10) || 0 } }))}
                  placeholder="Amount INR"
                  className="rounded-lg border border-white/15 bg-black/40 px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={content.gift.voucherNote || ""}
                  onChange={(e) => setContent((p) => ({ ...p, gift: { ...p.gift, voucherNote: e.target.value } }))}
                  placeholder="Gift note revealed inside box"
                  className="sm:col-span-2 rounded-lg border border-white/15 bg-black/40 px-2.5 py-2 text-xs"
                />
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setWizardStep(2)}
                className="flex-1 rounded-full border border-white/15 py-2.5 text-xs text-white/80 hover:bg-white/10"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setWizardStep(4)}
                className="flex-[2] rounded-full bg-amber-300/20 border border-amber-300/45 py-2.5 text-xs font-semibold text-amber-100 hover:bg-amber-300/30"
              >
                Next: Preview Live 3D &amp; Download PDF/HTML →
              </button>
            </div>
          </div>
          </>
          )}

          {/* 4. Final Preview & Download */}
          {wizardStep === 4 && (
          <div className="space-y-4">
            <h2 className="font-serif text-xl font-bold text-white">4. Preview First, Then Download Card</h2>
            <p className="text-xs leading-relaxed text-white/75">
              Compare every tier live! Watch the 3D Envelope, Sleigh Sky Arrival, VFX &amp; Revealed Card before downloading your Clickable WhatsApp PDF + Live 3D HTML file.
            </p>
            <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-white/15 bg-black/45 p-1.5">
              {(["free", "basic", "premium", "business"] as const).map((pid) => {
                const active = previewPlan === pid;
                const label =
                  pid === "free"
                    ? "Free"
                    : pid === "basic"
                      ? `₹${plans.basic?.priceInr ?? 49}`
                      : pid === "premium"
                        ? `★ ₹${plans.premium?.priceInr ?? 149}`
                        : `👑 ₹${plans.business?.priceInr ?? 499}`;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => {
                      setPreviewPlan(pid);
                      setGiftOpened(false);
                      setBurstNonce((n) => n + 1);
                    }}
                    className={`rounded-xl py-2 text-[11px] font-bold transition ${
                      active
                        ? pid === "business"
                          ? "bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 text-slate-950 shadow"
                          : "bg-amber-300 text-slate-950 shadow"
                        : "text-white/75 hover:bg-white/10"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="rounded-2xl border border-amber-300/30 bg-amber-300/10 p-4 space-y-3">
              <button
                type="button"
                onClick={() => setFullPreviewOpen(true)}
                className="min-h-12 w-full rounded-full bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 text-xs font-extrabold text-slate-950 shadow-lg hover:brightness-105"
              >
                Step 1: Watch Full Live 3D Card Preview ✦
              </button>
              <button
                type="button"
                onClick={() => setPublishOpen(true)}
                className="min-h-12 w-full rounded-full border border-emerald-400/50 bg-emerald-500/20 text-xs font-bold text-emerald-100 hover:bg-emerald-500/30"
              >
                Step 2: I&apos;m Happy — Get Clickable PDF &amp; 3D HTML →
              </button>
            </div>
            <button
              type="button"
              onClick={() => setWizardStep(3)}
              className="w-full rounded-full border border-white/15 py-2 text-xs text-white/75 hover:bg-white/10"
            >
              ← Back to Music &amp; Location
            </button>
          </div>
          )}
          </div>

          {/* Preview-First Sticky Action Bar */}
          <div className="sticky bottom-0 z-10 -mx-4 mt-6 border-t border-white/15 bg-[#090812]/95 p-3 backdrop-blur-md sm:-mx-6 sm:px-6">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFullPreviewOpen(true)}
                className="min-h-11 rounded-full bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 px-4 text-xs font-bold text-slate-950 shadow-lg hover:brightness-105"
              >
                Preview Full Live 3D ✦
              </button>
              <button
                type="button"
                onClick={() => setPublishOpen(true)}
                className="min-h-11 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-4 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/25"
              >
                Approve &amp; Get PDF/HTML →
              </button>
            </div>
          </div>
        </section>

        {/* Right Live 3D Preview Panel */}
        <section className={`relative min-h-[70dvh] bg-[#060b18] lg:col-span-7 lg:min-h-0 ${mobileTab === "edit" ? "hidden lg:block" : "block"}`}>
          <div className="pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-wrap items-center justify-between gap-2">
            <div className="rounded-full border border-amber-300/35 bg-black/65 px-3 py-1 text-[10px] font-semibold uppercase tracking-widest text-amber-200 backdrop-blur-md">
              Live 3D · {SCENE_THEMES[content.theme].name}
            </div>
            <div className="pointer-events-auto flex flex-wrap items-center gap-1 rounded-full border border-white/15 bg-black/75 p-1 backdrop-blur-xl">
              {(["free", "basic", "premium", "business"] as const).map((pid) => {
                const pCfg = plans[pid];
                const active = previewPlan === pid;
                const label =
                  pid === "free"
                    ? "Free ₹0"
                    : pid === "basic"
                      ? `Basic ₹${pCfg?.priceInr ?? 49}`
                      : pid === "premium"
                        ? `★ Premium ₹${pCfg?.priceInr ?? 149}`
                        : `👑 Royal VIP ₹${pCfg?.priceInr ?? 499}`;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => {
                      setPreviewPlan(pid);
                      setGiftOpened(false);
                      if (pid !== "free") {
                        setArrivalIntro(true);
                        setStageKey((k) => k + 1);
                      } else {
                        setArrivalIntro(false);
                      }
                      setBurstNonce((n) => n + 1);
                    }}
                    className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition ${
                      active
                        ? pid === "business"
                          ? "bg-gradient-to-r from-amber-200 via-yellow-300 to-amber-400 text-slate-950 shadow"
                          : "bg-amber-300 text-slate-950 shadow"
                        : "text-white/75 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
              {previewPlan !== "free" && (
                <button
                  type="button"
                  onClick={() => {
                    setGiftOpened(false);
                    setArrivalIntro(true);
                    setStageKey((k) => k + 1);
                    setBurstNonce((n) => n + 1);
                  }}
                  className="ml-0.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-2.5 py-1 text-[10px] font-semibold text-emerald-100 hover:bg-emerald-500/35"
                >
                  ↺ Replay Sky Arrival
                </button>
              )}
            </div>

            {/* Live Tier Visual Spec Strip */}
            <div className="pointer-events-auto flex w-full items-center justify-between gap-2 rounded-2xl border border-white/15 bg-black/70 px-3 py-1.5 text-[11px] text-white/85 backdrop-blur-xl">
              <span className="truncate">
                {previewPlan === "free"
                  ? "Static 3D-Lite · Plain Envelope · Watermark — compare higher tiers:"
                  : previewPlan === "basic"
                    ? "✧ 2-Reindeer Sky Sleigh · Clearcoat Gift · 2 Fireworks · Zero Watermark"
                    : previewPlan === "premium"
                      ? "✦ 4-Reindeer + Rudolph · Aurora · 2 Shooting Stars · 5 Fireworks · Gold Foil"
                      : "👑 6-Deer Royal Guard · 24K Moon Portal · Starlight Carpet · Twin Sparklers · 10-Shell Finale"}
              </span>
              {previewPlan === "free" && (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewPlan("premium");
                      setGiftOpened(false);
                      setArrivalIntro(true);
                      setStageKey((k) => k + 1);
                      setBurstNonce((n) => n + 1);
                    }}
                    className="rounded-full bg-amber-300 px-2.5 py-0.5 text-[10px] font-bold text-slate-950"
                  >
                    Try ★ ₹{plans.premium?.priceInr ?? 149}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewPlan("business");
                      setGiftOpened(false);
                      setArrivalIntro(true);
                      setStageKey((k) => k + 1);
                      setBurstNonce((n) => n + 1);
                    }}
                    className="rounded-full bg-gradient-to-r from-yellow-200 via-amber-300 to-yellow-400 px-2.5 py-0.5 text-[10px] font-bold text-slate-950"
                  >
                    Try 👑 ₹{plans.business?.priceInr ?? 499}
                  </button>
                </div>
              )}
            </div>
          </div>

          <RecipientStage3D
            key={stageKey}
            theme={content.theme}
            occasion={content.occasion}
            plan={previewPlan}
            headline={content.title}
            burstNonce={burstNonce}
            tier={previewPlan === "free" ? "low" : previewPlan === "basic" ? "medium" : "high"}
            pose={arrivalIntro ? "wave" : previewPlan === "free" ? "idle" : "present_gift"}
            treeLit={treeLit}
            giftOpened={giftOpened}
            media={content.media}
            introActive={arrivalIntro && previewPlan !== "free"}
            reducedMotion={false}
            shakeRef={shakeRef}
            onIntroComplete={() => setArrivalIntro(false)}
            onToggleTree={() => {
              setTreeLit((v) => !v);
              playSparkleChime();
            }}
            onOpenGift={() => {
              setGiftOpened((v) => !v);
              playSparkleChime();
            }}
            onTapSanta={() => playSparkleChime()}
            onSelectPhoto={() => {}}
            onDeclineTier={() => {}}
            onFallback2D={() => {}}
          />

          {/* Live Overlay Card Snippet */}
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 mx-auto max-w-md rounded-2xl border border-amber-300/30 bg-black/70 p-4 text-center backdrop-blur-xl">
            <p className="text-[10px] uppercase tracking-[0.26em] text-amber-300">For {content.recipientName}</p>
            <h3 className="mt-0.5 font-serif text-xl font-bold text-white">{content.title}</h3>
            <div
              className="mt-1 line-clamp-2 text-xs text-amber-50/90"
              dangerouslySetInnerHTML={{ __html: content.messageHtml }}
            />
          </div>
        </section>
      </div>

      {fullPreviewOpen && (
        <div className="fixed inset-0 z-50 bg-[#060914]">
          <RecipientExperience
            card={
              {
                id: "studio-preview",
                ownerId: "studio-preview",
                slug: "preview",
                theme: content.theme,
                plan: previewPlan,
                status: "published",
                passwordHash: null,
                content,
                expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
                viewsCount: 0,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              } satisfies CardRecord
            }
            plan={plans[previewPlan] || plans.premium}
            requiresPassword={false}
            previewControls={{
              onEdit: () => setFullPreviewOpen(false),
              onApprove: () => {
                setFullPreviewOpen(false);
                setPublishOpen(true);
              },
            }}
          />
        </div>
      )}

      {publishOpen && (
        <PublishCheckoutModal
          content={content}
          initialPlan={previewPlan}
          plans={plans}
          password={password}
          onClose={() => setPublishOpen(false)}
        />
      )}
    </div>
  );
}
