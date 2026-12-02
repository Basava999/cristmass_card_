import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbStore } from "@/lib/db/store";
import { checkRateLimit, cleanPlainText, containsProfanity, getClientIp } from "@/lib/security";

const ReplySchema = z.object({
  guestName: z.string().trim().min(1).max(40),
  message: z.string().trim().min(1).max(240),
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = dbStore.getCardBySlug(slug);
  if (!card) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ replies: dbStore.listReplies(card.id) });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`reply:${ip}`, 15, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  const { slug } = await params;
  const card = dbStore.getCardBySlug(slug);
  if (!card || card.status !== "published") {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }
  try {
    const parsed = ReplySchema.parse(await req.json());
    if (containsProfanity(parsed.guestName) || containsProfanity(parsed.message)) {
      return NextResponse.json({ error: "Please keep your message respectful." }, { status: 400 });
    }
    const reply = dbStore.addReply({
      cardId: card.id,
      guestName: cleanPlainText(parsed.guestName, 40),
      message: cleanPlainText(parsed.message, 240),
    });
    return NextResponse.json({ reply }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid reply" }, { status: 400 });
  }
}
