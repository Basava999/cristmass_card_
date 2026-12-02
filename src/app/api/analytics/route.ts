import { NextRequest, NextResponse } from "next/server";
import { dbStore } from "@/lib/db/store";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      cardId?: string;
      slug?: string;
      eventType?: string;
      qualityTier?: string;
      inAppBrowser?: string | null;
    };
    if (!body.slug || !body.eventType) {
      return NextResponse.json({ error: "Missing event fields" }, { status: 400 });
    }
    dbStore.logAnalytics({
      cardId: body.cardId,
      slug: body.slug.slice(0, 40),
      eventType: body.eventType.slice(0, 40),
      qualityTier: body.qualityTier?.slice(0, 20),
      inAppBrowser: body.inAppBrowser?.slice(0, 30) || undefined,
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
