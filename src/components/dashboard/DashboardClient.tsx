"use client";

import Link from "next/link";
import { useState } from "react";
import { SCENE_THEMES } from "@/lib/themes";
import type { CardRecord, UserRecord } from "@/lib/types";

export default function DashboardClient({
  initialUser,
  initialCards,
}: {
  initialUser: UserRecord;
  initialCards: CardRecord[];
}) {
  const [user, setUser] = useState(initialUser);
  const [cards, setCards] = useState(initialCards);
  const [emailInput, setEmailInput] = useState(initialUser.email);
  const [switching, setSwitching] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleSwitchCreator = async (e: React.FormEvent) => {
    e.preventDefault();
    setSwitching(true);
    try {
      const authRes = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailInput }),
      });
      const authJson = (await authRes.json()) as { user?: UserRecord };
      if (authRes.ok && authJson.user) {
        setUser(authJson.user);
        const cardsRes = await fetch(`/api/cards?ownerId=${encodeURIComponent(authJson.user.id)}`);
        const cardsJson = (await cardsRes.json()) as { cards?: CardRecord[] };
        if (cardsJson.cards) setCards(cardsJson.cards);
      }
    } finally {
      setSwitching(false);
    }
  };

  const copyCardUrl = async (card: CardRecord) => {
    const url = `${window.location.origin}/c/${card.slug}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(card.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <div className="min-h-screen bg-[#060914] text-white">
      <header className="border-b border-white/10 bg-black/35 px-4 py-4 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <Link href="/" className="font-serif text-xl font-bold text-amber-300">
            ✦ SantaLive Dashboard
          </Link>
          <div className="flex items-center gap-2 text-xs">
            <Link href="/admin/pricing" className="rounded-full border border-white/20 px-4 py-2 hover:bg-white/10">
              Admin Pricing
            </Link>
            <Link href="/create" className="rounded-full bg-amber-300 px-4 py-2 font-bold text-slate-950">
              + Create New Card
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        {/* Creator Summary & Referral Box */}
        <section className="grid gap-4 rounded-3xl border border-amber-300/25 bg-white/[0.04] p-5 lg:grid-cols-12">
          <div className="space-y-1 lg:col-span-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-amber-300">Creator Workspace</p>
            <h1 className="font-serif text-3xl font-bold">{user.name}</h1>
            <p className="text-xs text-white/65">{user.email}</p>
            <div className="pt-2 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-emerald-200">
                Referral Code: <strong className="font-mono">{user.referralCode}</strong>
              </span>
              <span className="rounded-full border border-amber-300/30 bg-amber-300/10 px-3 py-1 text-amber-200">
                {user.referralCredits} Referral Credits (₹149 value each)
              </span>
            </div>
          </div>

          <form onSubmit={handleSwitchCreator} className="flex flex-col justify-center gap-2 lg:col-span-6">
            <label className="text-[11px] uppercase tracking-wider text-white/60">
              Switch or Sign In Creator Email
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/45 px-3.5 py-2.5 text-xs text-white"
              />
              <button
                type="submit"
                disabled={switching}
                className="rounded-xl bg-amber-300 px-4 py-2 text-xs font-bold text-slate-950"
              >
                {switching ? "Loading…" : "Load Cards"}
              </button>
            </div>
          </form>
        </section>

        {/* Cards Grid */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold">Your Published 3D Cards ({cards.length})</h2>
          </div>

          {cards.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-8 text-center text-sm text-white/65">
              No cards found for this email yet.{" "}
              <Link href="/create" className="text-amber-300 underline">
                Create your first 3D card
              </Link>
              .
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {cards.map((card) => {
                const theme = SCENE_THEMES[card.theme];
                return (
                  <div
                    key={card.id}
                    className="flex flex-col justify-between rounded-3xl border border-white/15 bg-white/[0.04] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="rounded-full border border-amber-300/35 bg-amber-300/10 px-2.5 py-0.5 font-semibold uppercase text-amber-200">
                          {card.plan}
                        </span>
                        <span className="text-white/55">{card.viewsCount} views</span>
                      </div>
                      <h3 className="mt-2 font-serif text-xl font-bold text-white">{card.content.title}</h3>
                      <p className="text-xs text-white/60">
                        For {card.content.recipientName} · {theme.name}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs text-white/75">{card.content.messagePlain}</p>
                    </div>

                    <div className="mt-4 space-y-2 border-t border-white/10 pt-3">
                      <div className="flex items-center justify-between text-[11px] text-white/50">
                        <span>/c/{card.slug}</span>
                        <span>Expires {new Date(card.expiresAt).toLocaleDateString()}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 text-xs">
                        <Link
                          href={`/dashboard/${card.id}`}
                          className="rounded-full bg-amber-300 py-2 text-center font-bold text-slate-950"
                        >
                          Manage
                        </Link>
                        <button
                          type="button"
                          onClick={() => copyCardUrl(card)}
                          className="rounded-full border border-white/20 py-2 text-center hover:bg-white/10"
                        >
                          {copiedId === card.id ? "Copied ✓" : "Copy"}
                        </button>
                        <Link
                          href={`/c/${card.slug}`}
                          target="_blank"
                          className="rounded-full border border-amber-300/40 py-2 text-center text-amber-200 hover:bg-amber-300/10"
                        >
                          Open ↗
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
