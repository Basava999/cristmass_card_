import { NextRequest, NextResponse } from "next/server";
import { dbStore } from "@/lib/db/store";
import { fetchSupabaseCardBySlug } from "@/lib/db/supabase-sync";
import { buildStandaloneLiveCardHtml } from "@/lib/export-live-html";

export const runtime = "nodejs";

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = dbStore.getCardBySlug(slug) || (await fetchSupabaseCardBySlug(slug));
  if (!card || card.status === "removed" || card.status === "reported") {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }
  const { origin } = new URL(req.url);
  const { html, filename } = await buildStandaloneLiveCardHtml(card.content, {
    shareUrl: `${origin}/c/${card.slug}`,
    slug: card.slug,
    plan: card.plan,
  });

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
