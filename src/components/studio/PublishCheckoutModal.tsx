"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useRef, useState } from "react";
import type { CardContent, PlanConfig, PlanId } from "@/lib/types";

export default function PublishCheckoutModal({
  content,
  initialPlan,
  plans,
  password,
  onClose,
}: {
  content: CardContent;
  initialPlan: PlanId;
  plans: Record<PlanId, PlanConfig>;
  password: string;
  onClose: () => void;
}) {
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(initialPlan);
  const [email, setEmail] = useState("creator@santalive.app");
  const [couponCode, setCouponCode] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [publishedSlug, setPublishedSlug] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const fullUrl = publishedSlug ? `${origin}/c/${publishedSlug}` : "";

  useEffect(() => {
    if (!fullUrl || !qrCanvasRef.current) return;
    QRCode.toCanvas(qrCanvasRef.current, fullUrl, {
      width: 180,
      margin: 2,
      color: { dark: "#070b1a", light: "#fffcf2" },
    }).catch(() => {});
  }, [fullUrl]);

  const handlePublish = async () => {
    setPublishing(true);
    setError("");
    try {
      const res = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: selectedPlan,
          password: password || undefined,
          content,
        }),
      });
      const json = (await res.json()) as { card?: { slug: string }; error?: string };
      if (!res.ok || !json.card) {
        setError(json.error || "Could not publish card");
        return;
      }
      setPublishedSlug(json.card.slug);
    } catch {
      setError("Network error while publishing");
    } finally {
      setPublishing(false);
    }
  };

  const whatsappUrl = fullUrl
    ? `https://wa.me/?text=${encodeURIComponent(`🎄 ${content.title}\nOpen your 3D SantaLive card from ${content.senderName}: ${fullUrl}`)}`
    : "#";

  const copyLink = async () => {
    if (!fullUrl) return;
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Publish and share SantaLive card"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-amber-300/35 bg-[#0b0a14] p-6 text-white shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close publish modal"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
        >
          ×
        </button>

        {!publishedSlug ? (
          <div className="space-y-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-amber-300">Publish Your 3D Card</p>
              <h2 className="mt-1 font-serif text-2xl font-bold">Choose Plan &amp; Generate Link</h2>
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-wider text-white/60">Creator Email (for Dashboard &amp; Edits)</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(["free", "basic", "premium", "business"] as PlanId[]).map((pid) => {
                const p = plans[pid];
                const active = selectedPlan === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setSelectedPlan(pid)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      active ? "border-amber-300 bg-amber-300/15" : "border-white/12 bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <p className="text-xs font-semibold text-white">{p.name}</p>
                    <p className="mt-0.5 font-serif text-lg text-amber-200">
                      {p.priceInr === 0 ? "Free" : `₹${p.priceInr}`}
                    </p>
                    <p className="text-[10px] text-white/60">{p.durationDays} days</p>
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Coupon code (optional: SANTA50, FESTIVE20)"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs text-white"
            />

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <button
              type="button"
              onClick={handlePublish}
              disabled={publishing}
              className="min-h-12 w-full rounded-full bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 text-sm font-bold text-slate-950 shadow-lg hover:brightness-105 disabled:opacity-60"
            >
              {publishing ? "Publishing…" : "Generate Shareable 3D Link ✦"}
            </button>
          </div>
        ) : (
          <div className="space-y-4 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-emerald-300">✦ Your Card Is Live</p>
            <h2 className="font-serif text-2xl font-bold text-white">Ready to Share on WhatsApp!</h2>

            <div className="flex items-center gap-2 rounded-xl border border-amber-300/35 bg-black/50 p-2">
              <input type="text" readOnly value={fullUrl} className="min-w-0 flex-1 bg-transparent px-2 font-mono text-xs text-amber-100" />
              <button
                type="button"
                onClick={copyLink}
                className="rounded-lg bg-amber-300 px-3 py-1.5 text-xs font-semibold text-slate-950"
              >
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>

            <div className="flex justify-center">
              <div className="rounded-2xl border-2 border-amber-300/60 bg-[#fffcf2] p-2">
                <canvas ref={qrCanvasRef} className="h-36 w-36" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 rounded-full bg-emerald-500 py-3 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                Send on WhatsApp
              </a>
              <Link
                href={`/c/${publishedSlug}`}
                target="_blank"
                className="rounded-full border border-amber-300/50 bg-amber-300/15 py-2.5 text-xs font-semibold text-amber-100"
              >
                Open Live Card ↗
              </Link>
              <Link href="/dashboard" className="rounded-full border border-white/20 py-2.5 text-xs font-medium text-white">
                Sender Dashboard
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
