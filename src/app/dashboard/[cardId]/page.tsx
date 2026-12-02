import { notFound } from "next/navigation";
import CardInsightsClient from "@/components/dashboard/CardInsightsClient";
import { dbStore } from "@/lib/db/store";

export const dynamic = "force-dynamic";

export default async function DashboardCardDetailPage({
  params,
}: {
  params: Promise<{ cardId: string }>;
}) {
  const { cardId } = await params;
  const card = dbStore.getCardById(cardId);
  if (!card) notFound();

  const safeCard = { ...card, passwordHash: null };
  const rsvps = dbStore.listRsvps(card.id);
  const replies = dbStore.listReplies(card.id);
  const analytics = dbStore.listAnalyticsForCard(card.id);

  return <CardInsightsClient initialCard={safeCard} rsvps={rsvps} replies={replies} analytics={analytics} />;
}
