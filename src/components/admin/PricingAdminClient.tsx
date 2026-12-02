"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CouponRecord, PlanConfig, PlanId } from "@/lib/types";

interface SystemStatus {
  database: string;
  storage: string;
  payments: string;
  webhookConfigured: boolean;
  aiMode: string;
  cronProtected: boolean;
  adminProtected: boolean;
}

interface BulkPackInfo {
  id: string;
  label: string;
  cards: number;
  priceInr: number;
  perCardInr: number;
}

export default function PricingAdminClient({
  initialPlans,
  initialCoupons,
  bulkPacks,
}: {
  initialPlans: Record<PlanId, PlanConfig>;
  initialCoupons: CouponRecord[];
  bulkPacks: BulkPackInfo[];
}) {
  const [plans, setPlans] = useState(initialPlans);
  const [coupons, setCoupons] = useState(initialCoupons);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState("");

  const [newCode, setNewCode] = useState("");
  const [newPercent, setNewPercent] = useState(25);
  const [newMaxUses, setNewMaxUses] = useState(200);
  const [sysStatus, setSysStatus] = useState<SystemStatus | null>(null);

  useEffect(() => {
    fetch("/api/system/status")
      .then((r) => r.json())
      .then((d: SystemStatus) => setSysStatus(d))
      .catch(() => {});
  }, []);

  const savePlan = async (planId: PlanId) => {
    setSavingId(planId);
    setStatusMsg("");
    try {
      const p = plans[planId];
      const res = await fetch("/api/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          planPatch: {
            name: p.name,
            priceInr: Number(p.priceInr) || 0,
            durationDays: Math.max(1, Number(p.durationDays) || 7),
            badge: p.badge,
            watermark: p.watermark,
            lite3DOnly: p.lite3DOnly,
            allowsVoiceAndMusic: p.allowsVoiceAndMusic,
            allowsRsvp: p.allowsRsvp,
            allowsCustomBranding: p.allowsCustomBranding,
            maxMedia: Math.max(1, Math.min(10, Number(p.maxMedia) || 1)),
          },
        }),
      });
      const json = (await res.json()) as { plans?: Record<PlanId, PlanConfig>; error?: string };
      if (!res.ok || !json.plans) {
        setStatusMsg(json.error || "Could not update plan.");
        return;
      }
      setPlans(json.plans);
      setStatusMsg(`Saved ${p.name} pricing.`);
    } catch {
      setStatusMsg("Network error saving plan.");
    } finally {
      setSavingId(null);
    }
  };

  const upsertCoupon = async (coupon: CouponRecord) => {
    setSavingId(coupon.code);
    setStatusMsg("");
    try {
      const res = await fetch("/api/pricing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ coupon }),
      });
      const json = (await res.json()) as { coupons?: CouponRecord[]; error?: string };
      if (!res.ok || !json.coupons) {
        setStatusMsg(json.error || "Failed updating coupon.");
        return;
      }
      setCoupons(json.coupons);
      setStatusMsg(`Coupon ${coupon.code} updated.`);
    } catch {
      setStatusMsg("Network error updating coupon.");
    } finally {
      setSavingId(null);
    }
  };

  const handleAddCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCode.trim().toUpperCase();
    if (clean.length < 3) return;
    await upsertCoupon({
      code: clean,
      discountPercent: Math.max(1, Math.min(100, newPercent)),
      active: true,
      maxUses: Math.max(1, newMaxUses),
      uses: 0,
    });
    setNewCode("");
  };

  return (
    <div className="min-h-screen bg-[#060914] text-white">
      <header className="border-b border-white/10 bg-black/35 px-4 py-4 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/" className="font-serif text-xl font-bold text-amber-300">
              ✦ SantaLive Admin
            </Link>
            <p className="text-xs text-white/60">Editable INR Plan Tiers, Coupons &amp; Reseller Packs</p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <Link href="/dashboard" className="rounded-full border border-white/20 px-4 py-2 hover:bg-white/10">
              Sender Dashboard
            </Link>
            <Link href="/create" className="rounded-full bg-amber-300 px-4 py-2 font-semibold text-slate-950">
              Open Studio
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        {statusMsg && (
          <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-xs text-emerald-100">
            {statusMsg}
          </div>
        )}

        {sysStatus && (
          <section className="rounded-3xl border border-amber-300/25 bg-white/[0.04] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif text-xl font-bold">Cloud &amp; Live Launch Readiness</h2>
              <span className="text-xs text-white/60">Auto-switches to cloud providers when `.env` keys are added</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className={`rounded-full border px-3 py-1 ${sysStatus.database === "supabase" ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200" : "border-amber-300/30 bg-amber-300/10 text-amber-200"}`}>
                DB: {sysStatus.database === "supabase" ? "Supabase Postgres Live" : "Local JSON Fallback"}
              </span>
              <span className={`rounded-full border px-3 py-1 ${sysStatus.storage !== "local-disk" ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200" : "border-amber-300/30 bg-amber-300/10 text-amber-200"}`}>
                Storage: {sysStatus.storage}
              </span>
              <span className={`rounded-full border px-3 py-1 ${sysStatus.payments === "razorpay-live" ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200" : "border-amber-300/30 bg-amber-300/10 text-amber-200"}`}>
                UPI Gateway: {sysStatus.payments}
              </span>
              <span className={`rounded-full border px-3 py-1 ${sysStatus.webhookConfigured ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200" : "border-white/20 bg-white/5 text-white/70"}`}>
                Webhook Secret: {sysStatus.webhookConfigured ? "Set" : "Pending"}
              </span>
              <span className={`rounded-full border px-3 py-1 ${sysStatus.cronProtected ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200" : "border-white/20 bg-white/5 text-white/70"}`}>
                Cron Guard: {sysStatus.cronProtected ? "Set" : "Open"}
              </span>
              <span className={`rounded-full border px-3 py-1 ${sysStatus.adminProtected ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200" : "border-white/20 bg-white/5 text-white/70"}`}>
                Admin Guard: {sysStatus.adminProtected ? "Set" : "Open"}
              </span>
            </div>
          </section>
        )}

        <section className="space-y-4">
          <h1 className="font-serif text-3xl font-bold">Live Plan Configuration (INR)</h1>
          <div className="grid gap-4 md:grid-cols-2">
            {(["free", "basic", "premium", "business"] as PlanId[]).map((pid) => {
              const p = plans[pid];
              const updateLocal = (patch: Partial<PlanConfig>) =>
                setPlans((prev) => ({ ...prev, [pid]: { ...prev[pid], ...patch } }));

              return (
                <div key={pid} className="space-y-3 rounded-3xl border border-white/15 bg-white/[0.04] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-widest text-amber-300">{pid}</span>
                    <button
                      type="button"
                      disabled={savingId === pid}
                      onClick={() => savePlan(pid)}
                      className="rounded-full bg-amber-300 px-4 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-200 disabled:opacity-60"
                    >
                      {savingId === pid ? "Saving…" : "Save Plan"}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="text-white/60">Plan Name</span>
                      <input
                        type="text"
                        value={p.name}
                        onChange={(e) => updateLocal({ name: e.target.value })}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-white/60">Badge</span>
                      <input
                        type="text"
                        value={p.badge}
                        onChange={(e) => updateLocal({ badge: e.target.value })}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-white/60">Price (₹ INR)</span>
                      <input
                        type="number"
                        min={0}
                        value={p.priceInr}
                        onChange={(e) => updateLocal({ priceInr: Number(e.target.value) || 0 })}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-white/60">Active Days</span>
                      <input
                        type="number"
                        min={1}
                        value={p.durationDays}
                        onChange={(e) => updateLocal({ durationDays: Number(e.target.value) || 7 })}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-white/60">Max Ornaments</span>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={p.maxMedia}
                        onChange={(e) => updateLocal({ maxMedia: Number(e.target.value) || 1 })}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1 text-xs text-white/85">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={p.watermark}
                        onChange={(e) => updateLocal({ watermark: e.target.checked })}
                      />
                      Show Watermark
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={p.lite3DOnly}
                        onChange={(e) => updateLocal({ lite3DOnly: e.target.checked })}
                      />
                      3D-Lite Only
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={p.allowsVoiceAndMusic}
                        onChange={(e) => updateLocal({ allowsVoiceAndMusic: e.target.checked })}
                      />
                      Voice + Music
                    </label>
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={p.allowsRsvp}
                        onChange={(e) => updateLocal({ allowsRsvp: e.target.checked })}
                      />
                      RSVP Tracker
                    </label>
                    <label className="flex items-center gap-2 col-span-2">
                      <input
                        type="checkbox"
                        checked={p.allowsCustomBranding}
                        onChange={(e) => updateLocal({ allowsCustomBranding: e.target.checked })}
                      />
                      Custom Logo Branding &amp; Bulk Pack
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-3xl border border-white/15 bg-white/[0.04] p-5">
            <h2 className="font-serif text-2xl font-bold">Promo Coupons</h2>
            <form onSubmit={handleAddCoupon} className="grid grid-cols-4 gap-2 text-xs">
              <input
                type="text"
                placeholder="CODE25"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                className="col-span-2 rounded-xl border border-white/15 bg-black/40 px-3 py-2 uppercase text-white"
              />
              <input
                type="number"
                min={1}
                max={100}
                value={newPercent}
                onChange={(e) => setNewPercent(Number(e.target.value) || 10)}
                placeholder="% off"
                className="rounded-xl border border-white/15 bg-black/40 px-2.5 py-2 text-white"
              />
              <button type="submit" className="rounded-xl bg-amber-300 font-bold text-slate-950">
                Add
              </button>
              <label className="col-span-4 flex items-center justify-between text-white/60">
                <span>Max Redemptions:</span>
                <input
                  type="number"
                  min={1}
                  value={newMaxUses}
                  onChange={(e) => setNewMaxUses(Number(e.target.value) || 100)}
                  className="w-28 rounded-lg border border-white/15 bg-black/40 px-2 py-1 text-white"
                />
              </label>
            </form>

            <div className="space-y-2">
              {coupons.map((c) => (
                <div
                  key={c.code}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/35 px-4 py-2.5 text-xs"
                >
                  <div>
                    <span className="font-mono font-bold text-amber-200">{c.code}</span>
                    <span className="ml-2 text-white/75">{c.discountPercent}% OFF</span>
                    <span className="ml-2 text-white/45">
                      ({c.uses}/{c.maxUses} used)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => upsertCoupon({ ...c, active: !c.active })}
                    className={`rounded-full px-3 py-1 font-semibold ${
                      c.active ? "bg-emerald-400/20 text-emerald-200" : "bg-white/10 text-white/50"
                    }`}
                  >
                    {c.active ? "Active" : "Paused"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 rounded-3xl border border-white/15 bg-white/[0.04] p-5">
            <h2 className="font-serif text-2xl font-bold">Bulk &amp; Reseller Packs</h2>
            <p className="text-xs text-white/65">
              Configured for print shops, boutiques, and corporate event planners.
            </p>
            <div className="space-y-2.5">
              {bulkPacks.map((bp) => (
                <div
                  key={bp.id}
                  className="flex items-center justify-between rounded-2xl border border-amber-300/20 bg-amber-300/5 px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">{bp.label}</p>
                    <p className="text-white/60">
                      {bp.cards} cards · ₹{bp.perCardInr}/card effective
                    </p>
                  </div>
                  <span className="font-serif text-lg font-bold text-amber-200">₹{bp.priceInr}</span>
                </div>
              ))}
            </div>
            <p className="rounded-xl border border-white/10 bg-black/35 p-3 text-[11px] text-white/60">
              Security note: Set <code className="text-amber-200">ADMIN_SECRET</code> in <code className="text-amber-200">.env</code> before deploying publicly so <code className="text-amber-200">PATCH /api/pricing</code> enforces <code className="text-amber-200">x-admin-secret</code>.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
