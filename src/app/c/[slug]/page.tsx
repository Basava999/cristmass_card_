import type { Metadata } from "next";
import Link from "next/link";
import RecipientExperience from "@/components/recipient/RecipientExperience";
import { decodeStatelessCardToken } from "@/lib/card-token";
import { dbStore } from "@/lib/db/store";
import { fetchSupabaseCardBySlug } from "@/lib/db/supabase-sync";
import { sanitizeRichMessageHtml } from "@/lib/security";

export const dynamic = "force-dynamic";

async function resolveCard(slug: string, tokenParam?: string) {
  const fromDb = dbStore.getCardBySlug(slug) || (await fetchSupabaseCardBySlug(slug));
  if (fromDb) return fromDb;
  const rawToken = tokenParam || (slug.startsWith("tk_") ? slug.slice(3) : "");
  const decoded = rawToken ? decodeStatelessCardToken(rawToken, slug) : null;
  if (!decoded) return null;
  const san = sanitizeRichMessageHtml(decoded.content.messageHtml);
  decoded.content.messageHtml = san.html;
  decoded.content.messagePlain = san.plain;
  return decoded;
}

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { t } = await searchParams;
  const card = await resolveCard(slug, t);
  if (!card || card.status !== "published") {
    return { title: "Card Not Found — SantaLive" };
  }
  const ogUrl = `/api/og/${encodeURIComponent(slug)}`;
  return {
    title: `${card.content.title} — SantaLive 3D Card`,
    description: `For ${card.content.recipientName} from ${card.content.senderName}. Tap to open your live 3D Santa experience.`,
    openGraph: {
      title: card.content.title,
      description: `From ${card.content.senderName} · Tap to enter the 3D celebration`,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: card.content.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: card.content.title,
      description: `From ${card.content.senderName}`,
      images: [ogUrl],
    },
  };
}

export default async function RecipientCardPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { slug } = await params;
  const { t } = await searchParams;
  const card = await resolveCard(slug, t);

  if (!card || card.status === "removed" || card.status === "reported" || card.status === "expired" || new Date(card.expiresAt).getTime() <= Date.now()) {
    return (
      <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#07060d] p-6 text-center text-white">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-amber-300">SantaLive</p>
        <h1 className="mt-2 font-serif text-3xl font-bold">This festive card is unavailable or expired</h1>
        <p className="mt-2 max-w-md text-sm text-white/65">
          Cards remain live for 7 to 180 days depending on the creator&apos;s plan. Want to send your own?
        </p>
        <Link href="/create" className="mt-6 rounded-full bg-amber-300 px-6 py-3 text-sm font-bold text-slate-950">
          Create a 3D Santa Card →
        </Link>
      </main>
    );
  }

  dbStore.incrementViews(slug);
  const plans = dbStore.listPlans();
  const plan = plans[card.plan] || plans.free;
  const requiresPassword = Boolean(card.passwordHash);

  // Strip passwordHash & hide sensitive message payload until password verified
  const safeCard = requiresPassword
    ? {
        ...card,
        passwordHash: null,
        content: {
          ...card.content,
          messageHtml: "Protected by passcode.",
          messagePlain: "Protected by passcode.",
          gift: { enabled: false, mode: "upi_gift" as const },
        },
      }
    : { ...card, passwordHash: null };

  return <RecipientExperience card={safeCard} plan={plan} requiresPassword={requiresPassword} />;
}
