import { NextRequest, NextResponse } from "next/server";
import { dbStore } from "@/lib/db/store";
import { fetchSupabaseCardBySlug } from "@/lib/db/supabase-sync";
import { cleanPlainText, sanitizeRichMessageHtml, verifyPassword } from "@/lib/security";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = dbStore.getCardBySlug(slug) || (await fetchSupabaseCardBySlug(slug));
  if (!card || card.status !== "published") {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }
  const { passwordHash: _pw, ...safe } = card;
  void _pw;
  return NextResponse.json({ card: safe, requiresPassword: Boolean(card.passwordHash) });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = dbStore.getCardBySlug(slug) || (await fetchSupabaseCardBySlug(slug));
  if (!card || card.status !== "published") {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }
  const body = (await req.json().catch(() => ({}))) as { password?: string };
  if (card.passwordHash) {
    if (!body.password || !verifyPassword(body.password, card.passwordHash)) {
      return NextResponse.json({ error: "Invalid passcode" }, { status: 403 });
    }
  }
  const { passwordHash: _pw, ...safe } = card;
  void _pw;
  return NextResponse.json({ card: safe });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = dbStore.getCardBySlug(slug);
  if (!card) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = (await req.json().catch(() => ({}))) as Partial<{
    title: string;
    messageHtml: string;
    venueName: string;
    addressText: string;
    dressCode: string;
    rsvpEnabled: boolean;
  }>;

  const nextContent = { ...card.content };
  if (typeof body.title === "string") nextContent.title = cleanPlainText(body.title, 90);
  if (typeof body.messageHtml === "string") {
    const san = sanitizeRichMessageHtml(body.messageHtml);
    nextContent.messageHtml = san.html;
    nextContent.messagePlain = san.plain;
  }
  if (typeof body.venueName === "string") nextContent.venueName = cleanPlainText(body.venueName, 90);
  if (typeof body.addressText === "string") nextContent.addressText = cleanPlainText(body.addressText, 240);
  if (typeof body.dressCode === "string") nextContent.dressCode = cleanPlainText(body.dressCode, 80);
  if (typeof body.rsvpEnabled === "boolean") nextContent.rsvpEnabled = body.rsvpEnabled;

  const updated = dbStore.updateCard(card.id, { content: nextContent });
  return NextResponse.json({ card: updated });
}
