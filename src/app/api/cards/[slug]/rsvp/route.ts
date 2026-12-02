import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbStore } from "@/lib/db/store";
import { checkRateLimit, cleanPlainText, containsProfanity, getClientIp } from "@/lib/security";

const RsvpSchema = z.object({
  guestName: z.string().trim().min(1).max(40),
  status: z.enum(["yes", "maybe", "no"]),
  attendeeCount: z.number().int().min(1).max(20).default(1),
  note: z.string().max(180).optional().default(""),
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = dbStore.getCardBySlug(slug);
  if (!card) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ rsvps: dbStore.listRsvps(card.id) });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`rsvp:${ip}`, 15, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }
  const { slug } = await params;
  const card = dbStore.getCardBySlug(slug);
  if (!card || card.status !== "published") {
    return NextResponse.json({ error: "Card not found" }, { status: 404 });
  }
  try {
    const parsed = RsvpSchema.parse(await req.json());
    if (containsProfanity(parsed.guestName) || containsProfanity(parsed.note)) {
      return NextResponse.json({ error: "Please keep names and notes friendly." }, { status: 400 });
    }
    const rsvp = dbStore.addRsvp({
      cardId: card.id,
      guestName: cleanPlainText(parsed.guestName, 40),
      status: parsed.status,
      attendeeCount: parsed.attendeeCount,
      note: cleanPlainText(parsed.note, 180),
    });
    return NextResponse.json({ rsvp }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid RSVP" }, { status: 400 });
  }
}
