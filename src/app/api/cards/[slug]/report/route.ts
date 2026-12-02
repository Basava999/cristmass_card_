import { NextRequest, NextResponse } from "next/server";
import { dbStore } from "@/lib/db/store";
import { checkRateLimit, cleanPlainText, getClientIp } from "@/lib/security";

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`report:${ip}`, 5, 300_000)) {
    return NextResponse.json({ error: "Too many reports" }, { status: 429 });
  }
  const { slug } = await params;
  const card = dbStore.getCardBySlug(slug);
  if (!card) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as { reason?: string };
  const reason = cleanPlainText(body.reason || "Abuse reported", 200);
  const report = dbStore.addReport(card.id, reason);
  return NextResponse.json({ ok: true, reportId: report.id });
}
