import { NextRequest, NextResponse } from "next/server";
import { buildStandaloneLiveCardHtml } from "@/lib/export-live-html";
import type { CardContent, PlanId } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      content?: CardContent;
      shareUrl?: string;
      slug?: string;
      plan?: PlanId;
    };
    if (!body?.content || !body.content.title) {
      return NextResponse.json({ error: "Missing card content payload." }, { status: 400 });
    }
    const { html, filename } = await buildStandaloneLiveCardHtml(body.content, {
      shareUrl: body.shareUrl,
      slug: body.slug,
      plan: body.plan,
    });

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Could not export standalone HTML card." }, { status: 400 });
  }
}
