"use client";

import Link from "next/link";
import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  downloadClickableCardPdf,
  downloadLuxuryPosterPng,
  renderLuxuryInvitationCanvas,
  shareCardImageToWhatsApp,
} from "@/lib/card-export-kit";
import { encodeStatelessCardToken } from "@/lib/card-token";
import type { CardContent, PlanConfig, PlanId, UserRecord } from "@/lib/types";

interface OrderPreview {
  orderId: string;
  razorpayOrderId: string;
  keyId: string;
  mode: "razorpay" | "sandbox";
  baseInr: number;
  couponDiscountInr: number;
  referralDiscountInr: number;
  amountInr: number;
  couponValid: boolean;
  user: UserRecord;
}

declare global {
  interface Window {
    Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpaySdk(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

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
  const [creatorName, setCreatorName] = useState(content.senderName || "");
  const [referredByCode, setReferredByCode] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [useReferralCredit, setUseReferralCredit] = useState(false);
  const [bulkCount, setBulkCount] = useState(1);

  const [sessionUser, setSessionUser] = useState<UserRecord | null>(null);
  const [sandboxOrder, setSandboxOrder] = useState<OrderPreview | null>(null);
  const [upiVpa, setUpiVpa] = useState("demo@okicici");

  const [publishing, setPublishing] = useState(false);
  const [exportingKind, setExportingKind] = useState<string | null>(null);
  const [previewThumb, setPreviewThumb] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [publishedCard, setPublishedCard] = useState<{ id: string; slug: string; bulkPaths: string[] } | null>(null);
  const [copied, setCopied] = useState(false);
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const statelessToken = useMemo(
    () => encodeStatelessCardToken(content, content.theme, selectedPlan),
    [content, selectedPlan]
  );
  const fullUrl = publishedCard ? `${origin}/c/${publishedCard.slug}?t=${statelessToken}` : "";

  useEffect(() => {
    if (!fullUrl) return;
    renderLuxuryInvitationCanvas(
      { ...content, plan: selectedPlan, customBrandName: content.customBrandName },
      fullUrl
    )
      .then((c) => setPreviewThumb(c.toDataURL("image/jpeg", 0.85)))
      .catch(() => {});
  }, [content, fullUrl, selectedPlan]);

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d: { user?: UserRecord }) => {
        if (d.user) {
          setSessionUser(d.user);
          setEmail(d.user.email);
          setCreatorName((prev) => prev || d.user?.name || "");
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!fullUrl || !qrCanvasRef.current) return;
    QRCode.toCanvas(qrCanvasRef.current, fullUrl, {
      width: 180,
      margin: 2,
      color: { dark: "#070b1a", light: "#fffcf2" },
    }).catch(() => {});
  }, [fullUrl]);

  const publishVerifiedCard = useCallback(
    async (userId: string, orderId: string) => {
      const res = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ownerId: userId,
          orderId,
          bulkCount: selectedPlan === "business" ? bulkCount : 1,
          plan: selectedPlan,
          password: password || undefined,
          content,
        }),
      });
      const json = (await res.json()) as {
        card?: { id: string; slug: string };
        bulkPaths?: string[];
        error?: string;
      };
      if (!res.ok || !json.card) {
        setError(json.error || "Could not publish card");
        return;
      }
      setSandboxOrder(null);
      setPublishedCard({
        id: json.card.id,
        slug: json.card.slug,
        bulkPaths: json.bulkPaths || [`/c/${json.card.slug}`],
      });
    },
    [bulkCount, content, password, selectedPlan]
  );

  const handleStartCheckout = async () => {
    setPublishing(true);
    setError("");
    try {
      const authRes = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          name: creatorName || content.senderName,
          referredByCode: referredByCode || undefined,
        }),
      });
      const authJson = (await authRes.json()) as { user?: UserRecord; error?: string };
      if (!authRes.ok || !authJson.user) {
        setError(authJson.error || "Enter a valid email to manage your card.");
        return;
      }
      setSessionUser(authJson.user);

      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: authJson.user.email,
          name: creatorName || authJson.user.name,
          plan: selectedPlan,
          couponCode: couponCode.trim() || undefined,
          useReferralCredit,
        }),
      });
      const ord = (await orderRes.json()) as {
        order?: { id: string; razorpayOrderId: string };
        keyId?: string;
        mode?: "razorpay" | "sandbox";
        baseInr?: number;
        couponDiscountInr?: number;
        referralDiscountInr?: number;
        amountInr?: number;
        couponValid?: boolean;
        user?: UserRecord;
        error?: string;
      };
      if (!orderRes.ok || !ord.order || !ord.user) {
        setError(ord.error || "Could not create checkout order.");
        return;
      }

      if (ord.amountInr === 0) {
        const verRes = await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            razorpayOrderId: ord.order.razorpayOrderId,
            sandboxApprove: true,
            useReferralCredit,
          }),
        });
        if (!verRes.ok) {
          setError("Could not apply coupon / credit.");
          return;
        }
        await publishVerifiedCard(ord.user.id, ord.order.id);
        return;
      }

      if (ord.mode === "razorpay") {
        const loaded = await loadRazorpaySdk();
        if (loaded && window.Razorpay) {
          const rzp = new window.Razorpay({
            key: ord.keyId,
            amount: (ord.amountInr || 0) * 100,
            currency: "INR",
            name: "SantaLive",
            description: `${plans[selectedPlan].name} 3D Greeting Card`,
            order_id: ord.order.razorpayOrderId,
            prefill: { email: ord.user.email, name: ord.user.name },
            theme: { color: "#f6c945" },
            handler: async (resp: Record<string, string>) => {
              const ver = await fetch("/api/payments/verify", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  razorpayOrderId: resp.razorpay_order_id,
                  razorpayPaymentId: resp.razorpay_payment_id,
                  razorpaySignature: resp.razorpay_signature,
                  useReferralCredit,
                }),
              });
              if (ver.ok && ord.order && ord.user) {
                await publishVerifiedCard(ord.user.id, ord.order.id);
              } else {
                setError("Razorpay signature verification failed.");
              }
            },
          });
          rzp.open();
          return;
        }
      }

      setSandboxOrder({
        orderId: ord.order.id,
        razorpayOrderId: ord.order.razorpayOrderId,
        keyId: ord.keyId || "rzp_test_sandbox",
        mode: ord.mode || "sandbox",
        baseInr: ord.baseInr || 0,
        couponDiscountInr: ord.couponDiscountInr || 0,
        referralDiscountInr: ord.referralDiscountInr || 0,
        amountInr: ord.amountInr || 0,
        couponValid: Boolean(ord.couponValid),
        user: ord.user,
      });
    } catch {
      setError("Network error while starting checkout.");
    } finally {
      setPublishing(false);
    }
  };

  const handleConfirmSandboxUpi = async () => {
    if (!sandboxOrder) return;
    setPublishing(true);
    setError("");
    try {
      const verRes = await fetch("/api/payments/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpayOrderId: sandboxOrder.razorpayOrderId,
          sandboxApprove: true,
          useReferralCredit,
        }),
      });
      if (!verRes.ok) {
        setError("Test UPI verification failed.");
        return;
      }
      await publishVerifiedCard(sandboxOrder.user.id, sandboxOrder.orderId);
    } catch {
      setError("Could not complete test UPI payment.");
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

  const handleDownloadPdf = async () => {
    if (!publishedCard || !fullUrl) return;
    setExportingKind("pdf");
    try {
      await downloadClickableCardPdf({ ...content, plan: selectedPlan }, fullUrl, publishedCard.slug);
    } finally {
      setExportingKind(null);
    }
  };

  const handleDownloadHtml = async () => {
    if (!publishedCard || !fullUrl) return;
    setExportingKind("html");
    try {
      const res = await fetch("/api/export-html", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, shareUrl: fullUrl, slug: publishedCard.slug, plan: selectedPlan }),
      });
      if (!res.ok) return;
      const blob = await res.blob();
      const bUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = bUrl;
      a.download = `${publishedCard.slug}-live-3d-card.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(bUrl), 2000);
    } finally {
      setExportingKind(null);
    }
  };

  const handleDownloadPng = async () => {
    if (!publishedCard || !fullUrl) return;
    setExportingKind("png");
    try {
      await downloadLuxuryPosterPng({ ...content, plan: selectedPlan }, fullUrl, publishedCard.slug);
    } finally {
      setExportingKind(null);
    }
  };

  const handleShareWhatsAppCard = async () => {
    if (!publishedCard || !fullUrl) return;
    setExportingKind("wa");
    try {
      await shareCardImageToWhatsApp({ ...content, plan: selectedPlan }, fullUrl, publishedCard.slug);
    } finally {
      setExportingKind(null);
    }
  };

  const activePlanCfg = plans[selectedPlan];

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

        {publishedCard ? (
          <div className="space-y-4 text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-emerald-300">✦ Your Royal 3D Card Is Ready</p>
            <h2 className="font-serif text-2xl font-bold text-white">Download Preview Card or Live 3D HTML</h2>

            {/* Miniature Visual Card Preview */}
            {previewThumb && (
              <div className="flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewThumb}
                  alt="Royal clickable invitation preview"
                  className="h-44 w-auto rounded-2xl border border-amber-300/45 shadow-[0_12px_36px_rgba(251,191,36,0.2)]"
                />
              </div>
            )}

            {/* Primary 3-in-1 Professional Share Kit */}
            <div className="space-y-2 text-left">
              <button
                type="button"
                onClick={handleDownloadPdf}
                disabled={exportingKind === "pdf"}
                className="w-full rounded-2xl bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 px-4 py-3 text-left text-slate-950 shadow-lg hover:brightness-105 disabled:opacity-60"
              >
                <p className="text-xs font-extrabold">
                  {exportingKind === "pdf" ? "Generating Clickable PDF…" : "📄 Download Clickable Invitation PDF (Best for WhatsApp)"}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-900/80">
                  Shows a rich visual card in WhatsApp chat — relatives tap the card to launch the Live 3D Experience.
                </p>
              </button>

              <button
                type="button"
                onClick={handleShareWhatsAppCard}
                disabled={exportingKind === "wa"}
                className="w-full rounded-2xl bg-emerald-500 px-4 py-3 text-left text-slate-950 shadow hover:bg-emerald-400 disabled:opacity-60"
              >
                <p className="text-xs font-extrabold">
                  {exportingKind === "wa" ? "Preparing Poster…" : "📲 Share Visual Card Poster + Link on WhatsApp"}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-900/80">
                  Attaches the embossed card image directly with your invitation message &amp; link.
                </p>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  disabled={exportingKind === "html"}
                  className="rounded-xl border border-indigo-300/45 bg-indigo-500/20 px-3 py-2.5 text-xs font-semibold text-indigo-100 hover:bg-indigo-500/30 disabled:opacity-60"
                >
                  {exportingKind === "html" ? "Exporting…" : "✨ Live 3D .html File"}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={exportingKind === "png"}
                  className="rounded-xl border border-amber-300/35 bg-white/5 px-3 py-2.5 text-xs font-semibold text-amber-100 hover:bg-white/10 disabled:opacity-60"
                >
                  {exportingKind === "png" ? "Saving…" : "🖼️ HD Poster .png"}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-black/50 p-2">
              <input type="text" readOnly value={fullUrl} className="min-w-0 flex-1 bg-transparent px-2 font-mono text-[11px] text-amber-100" />
              <button
                type="button"
                onClick={copyLink}
                className="rounded-lg bg-amber-300 px-3 py-1.5 text-xs font-semibold text-slate-950"
              >
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>

            <div className="flex items-center justify-center gap-4">
              <div className="rounded-xl border border-amber-300/50 bg-[#fffcf2] p-1.5">
                <canvas ref={qrCanvasRef} className="h-24 w-24" />
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <Link
                  href={publishedCard ? `/c/${publishedCard.slug}?t=${statelessToken}` : "/"}
                  target="_blank"
                  className="rounded-full border border-amber-300/50 bg-amber-300/15 py-2 text-xs font-semibold text-amber-100"
                >
                  Open Live Card ↗
                </Link>
                <Link href={`/dashboard/${publishedCard.id}`} className="rounded-full border border-white/20 py-2 text-xs font-medium text-white">
                  Manage &amp; RSVPs
                </Link>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-emerald-400/35 py-1.5 text-[11px] font-medium text-emerald-200"
                >
                  Send Link Only ↗
                </a>
              </div>
            </div>

            {publishedCard.bulkPaths.length > 1 && (
              <div className="rounded-2xl border border-white/15 bg-white/5 p-3 text-left">
                <p className="text-xs font-semibold text-amber-200">
                  Generated {publishedCard.bulkPaths.length} Business Pack Links:
                </p>
                <div className="mt-1.5 max-h-24 space-y-1 overflow-y-auto font-mono text-[11px] text-white/80">
                  {publishedCard.bulkPaths.map((bp) => (
                    <div key={bp}>{`${origin}${bp}`}</div>
                  ))}
                </div>
              </div>
            )}

            {sessionUser && (
              <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-xs text-emerald-100">
                Give 1 card, get 1 card! Share your referral code{" "}
                <span className="font-mono font-bold text-amber-200">{sessionUser.referralCode}</span> with friends.
              </div>
            )}
          </div>
        ) : sandboxOrder ? (
          <div className="space-y-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-amber-300">Razorpay UPI Test Sandbox</p>
              <h2 className="mt-1 font-serif text-2xl font-bold">Pay ₹{sandboxOrder.amountInr} via UPI</h2>
              <p className="mt-1 text-xs text-white/65">Order ID: {sandboxOrder.razorpayOrderId}</p>
            </div>

            <div className="rounded-2xl border border-amber-300/30 bg-white/5 p-4 text-xs space-y-1.5">
              <div className="flex justify-between text-white/80">
                <span>{activePlanCfg.name}</span>
                <span>₹{sandboxOrder.baseInr}</span>
              </div>
              {sandboxOrder.couponDiscountInr > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>Coupon Discount</span>
                  <span>-₹{sandboxOrder.couponDiscountInr}</span>
                </div>
              )}
              {sandboxOrder.referralDiscountInr > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>Referral Credit</span>
                  <span>-₹{sandboxOrder.referralDiscountInr}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-white/15 pt-2 text-sm font-bold text-amber-200">
                <span>Total Payable (UPI / Card)</span>
                <span>₹{sandboxOrder.amountInr}</span>
              </div>
            </div>

            <div>
              <label className="text-[11px] uppercase tracking-wider text-white/60">Test UPI ID (GPay / PhonePe / Paytm)</label>
              <input
                type="text"
                value={upiVpa}
                onChange={(e) => setUpiVpa(e.target.value)}
                className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-xs text-white"
              />
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSandboxOrder(null)}
                className="flex-1 rounded-full border border-white/20 py-3 text-xs font-medium text-white"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={handleConfirmSandboxUpi}
                disabled={publishing}
                className="flex-[2] rounded-full bg-gradient-to-r from-emerald-400 to-emerald-500 py-3 text-xs font-bold text-slate-950"
              >
                {publishing ? "Verifying UPI…" : `Approve ₹${sandboxOrder.amountInr} UPI Payment ✓`}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-amber-300">Publish Your 3D Card</p>
              <h2 className="mt-1 font-serif text-2xl font-bold">Creator Account &amp; Plan</h2>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-white/60">Creator Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="text-[11px] uppercase tracking-wider text-white/60">Referral Code (Optional)</label>
                <input
                  type="text"
                  value={referredByCode}
                  onChange={(e) => setReferredByCode(e.target.value.toUpperCase())}
                  placeholder="e.g. AARAV25"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs uppercase text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(["free", "basic", "premium", "business"] as PlanId[]).map((pid) => {
                const p = plans[pid];
                const active = selectedPlan === pid;
                const vfxLine =
                  pid === "free"
                    ? "Static Lite · Watermark"
                    : pid === "basic"
                      ? "2-Deer Sky Sleigh · No Watermark"
                      : pid === "premium"
                        ? "4-Deer + Rudolph · Aurora · Voice"
                        : "👑 6-Deer Royal Guard · Portal · Sparklers";
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setSelectedPlan(pid)}
                    className={`rounded-2xl border p-3 text-left transition ${
                      active
                        ? pid === "business"
                          ? "border-amber-300 bg-gradient-to-br from-amber-300/25 via-rose-950/35 to-amber-500/15 shadow-[0_0_24px_rgba(251,191,36,0.22)]"
                          : "border-amber-300 bg-amber-300/15"
                        : pid === "business"
                          ? "border-amber-300/35 bg-amber-300/[0.06] hover:bg-amber-300/15"
                          : "border-white/12 bg-white/5 hover:bg-white/10"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-semibold text-white">{p.name}</p>
                      <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-200">
                        {p.durationDays}d
                      </span>
                    </div>
                    <p className="mt-0.5 font-serif text-lg font-bold text-amber-200">
                      {p.priceInr === 0 ? "Free" : `₹${p.priceInr}`}
                    </p>
                    <p className="mt-0.5 text-[10px] leading-snug text-white/70">{vfxLine}</p>
                  </button>
                );
              })}
            </div>

            {selectedPlan === "business" && (
              <div className="rounded-2xl border border-amber-300/25 bg-amber-300/10 p-3">
                <label className="flex items-center justify-between text-xs text-amber-100">
                  <span>Generate unique links in batch (1–50):</span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={bulkCount}
                    onChange={(e) => setBulkCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                    className="w-20 rounded-lg border border-white/20 bg-black/40 px-2 py-1 text-center text-xs text-white"
                  />
                </label>
              </div>
            )}

            <input
              type="text"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
              placeholder="Coupon code (try SANTA50, FESTIVE20, FIRSTFREE)"
              className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs text-white"
            />

            {sessionUser && sessionUser.referralCredits > 0 && activePlanCfg.priceInr > 0 && (
              <label className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-100">
                <input
                  type="checkbox"
                  checked={useReferralCredit}
                  onChange={(e) => setUseReferralCredit(e.target.checked)}
                />
                Apply 1 Referral Credit (-₹149 · {sessionUser.referralCredits} available)
              </label>
            )}

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <button
              type="button"
              onClick={handleStartCheckout}
              disabled={publishing}
              className="min-h-12 w-full rounded-full bg-gradient-to-r from-amber-200 via-amber-300 to-amber-400 text-sm font-bold text-slate-950 shadow-lg hover:brightness-105 disabled:opacity-60"
            >
              {publishing
                ? "Initializing…"
                : activePlanCfg.priceInr === 0
                  ? "Publish Free Card ✦"
                  : `Continue to ₹${activePlanCfg.priceInr} UPI Checkout ✦`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
