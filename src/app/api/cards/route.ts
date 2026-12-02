import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbStore, generateShortSlug } from "@/lib/db/store";
import { checkRateLimit, cleanPlainText, containsProfanity, getClientIp, hashPassword, sanitizeRichMessageHtml } from "@/lib/security";
import type { CardContent, PlanId } from "@/lib/types";

const CreateCardSchema = z.object({
  ownerId: z.string().optional().default("user-demo-creator"),
  orderId: z.string().optional(),
  bulkCount: z.number().int().min(1).max(50).optional().default(1),
  plan: z.enum(["free", "basic", "premium", "business"]).default("free"),
  password: z.string().max(40).optional(),
  content: z.object({
    occasion: z.enum(["christmas_party", "christmas_wish", "new_year", "gift", "diwali", "pongal", "eid", "birthday", "wedding"]),
    theme: z.enum(["snowy-village", "cozy-fireplace", "north-pole-workshop", "starry-sleigh-night", "golden-luxe"]),
    title: z.string().trim().min(1).max(90),
    messageHtml: z.string().min(1).max(2000),
    senderName: z.string().trim().min(1).max(60),
    recipientName: z.string().trim().min(1).max(60),
    eventDateTime: z.string().max(40).optional(),
    timezone: z.string().max(60).optional(),
    venueName: z.string().max(100).optional(),
    addressText: z.string().max(240).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
    dressCode: z.string().max(80).optional(),
    rsvpEnabled: z.boolean().default(true),
    musicTrack: z.enum(["jingle-joy", "silent-starlight", "wish-magic", "fireside-cocoa", "golden-waltz"]).default("jingle-joy"),
    voiceUrl: z.string().max(500).optional(),
    voiceCaptions: z.string().max(450).optional(),
    media: z.array(z.object({
      id: z.string(),
      kind: z.enum(["photo", "video", "voice", "logo"]),
      url: z.string().max(600000),
      caption: z.string().max(100).optional(),
    })).max(6).default([]),
    surpriseMode: z.enum(["none", "tap", "shake", "scratch"]).default("tap"),
    unlockAtIso: z.string().max(50).optional(),
    gift: z.object({
      enabled: z.boolean().default(false),
      mode: z.enum(["upi_gift", "partner_voucher"]).default("upi_gift"),
      upiId: z.string().max(80).optional(),
      payeeName: z.string().max(80).optional(),
      amountInr: z.number().min(0).max(100000).optional(),
      wishlistUrl: z.string().max(300).optional(),
      voucherBrand: z.string().max(60).optional(),
      voucherCode: z.string().max(60).optional(),
      voucherNote: z.string().max(260).optional(),
    }).default({ enabled: false, mode: "upi_gift" }),
    customBrandName: z.string().max(60).optional(),
    customLogoUrl: z.string().max(500).optional(),
  }),
});

export async function GET(req: NextRequest) {
  const ownerId = new URL(req.url).searchParams.get("ownerId") || "user-demo-creator";
  const cards = dbStore.listCardsByOwner(ownerId).map(({ passwordHash, ...rest }) => ({
    ...rest,
    hasPassword: Boolean(passwordHash),
  }));
  return NextResponse.json({ cards });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`create:${ip}`, 15, 60_000)) {
    return NextResponse.json({ error: "Too many cards created. Please wait a minute." }, { status: 429 });
  }

  try {
    const raw = await req.json();
    const parsed = CreateCardSchema.parse(raw);
    const { html, plain } = sanitizeRichMessageHtml(parsed.content.messageHtml);

    const combinedCheck = `${parsed.content.title} ${plain} ${parsed.content.senderName} ${parsed.content.recipientName}`;
    if (containsProfanity(combinedCheck)) {
      return NextResponse.json({ error: "Message contains blocked language." }, { status: 400 });
    }

    const plans = dbStore.listPlans();
    const planCfg = plans[parsed.plan as PlanId] || plans.free;
    const expiresAt = new Date(Date.now() + planCfg.durationDays * 86400_000).toISOString();

    const cleanContent: CardContent = {
      occasion: parsed.content.occasion,
      theme: parsed.content.theme,
      title: cleanPlainText(parsed.content.title, 90),
      messageHtml: html,
      messagePlain: plain,
      senderName: cleanPlainText(parsed.content.senderName, 60),
      recipientName: cleanPlainText(parsed.content.recipientName, 60),
      eventDateTime: parsed.content.eventDateTime,
      timezone: parsed.content.timezone || "Asia/Kolkata",
      venueName: parsed.content.venueName ? cleanPlainText(parsed.content.venueName, 100) : undefined,
      addressText: parsed.content.addressText ? cleanPlainText(parsed.content.addressText, 240) : undefined,
      lat: parsed.content.lat,
      lng: parsed.content.lng,
      dressCode: parsed.content.dressCode ? cleanPlainText(parsed.content.dressCode, 80) : undefined,
      rsvpEnabled: planCfg.allowsRsvp ? parsed.content.rsvpEnabled : false,
      musicTrack: parsed.content.musicTrack,
      voiceUrl: planCfg.allowsVoiceAndMusic ? parsed.content.voiceUrl : undefined,
      voiceCaptions: parsed.content.voiceCaptions ? cleanPlainText(parsed.content.voiceCaptions, 450) : plain,
      media: parsed.content.media.slice(0, planCfg.maxMedia),
      surpriseMode: parsed.content.surpriseMode,
      unlockAtIso: parsed.content.unlockAtIso || undefined,
      gift: parsed.content.gift,
      customBrandName: planCfg.allowsCustomBranding && parsed.content.customBrandName
        ? cleanPlainText(parsed.content.customBrandName, 60)
        : undefined,
      customLogoUrl: planCfg.allowsCustomBranding ? parsed.content.customLogoUrl : undefined,
    };

    if (parsed.orderId) {
      const ord = dbStore.getOrderById(parsed.orderId);
      if (!ord || ord.status !== "paid") {
        return NextResponse.json({ error: "Order has not completed UPI/card payment yet." }, { status: 402 });
      }
    }

    const totalToMint = planCfg.allowsCustomBranding ? Math.min(50, parsed.bulkCount || 1) : 1;
    const ownerId = parsed.ownerId || "user-demo-creator";
    const passwordHash = parsed.password?.trim() ? hashPassword(parsed.password.trim()) : null;

    const primaryCard = dbStore.createCard({
      ownerId,
      slug: generateShortSlug(),
      theme: cleanContent.theme,
      plan: planCfg.id,
      status: "published",
      passwordHash,
      content: cleanContent,
      expiresAt,
    });

    const bulkPaths: string[] = [`/c/${primaryCard.slug}`];
    for (let i = 1; i < totalToMint; i++) {
      const clone = dbStore.createCard({
        ownerId,
        slug: generateShortSlug(),
        theme: cleanContent.theme,
        plan: planCfg.id,
        status: "published",
        passwordHash,
        content: {
          ...cleanContent,
          title: `${cleanContent.title} (#${i + 1})`.slice(0, 90),
        },
        expiresAt,
      });
      bulkPaths.push(`/c/${clone.slug}`);
    }

    const { passwordHash: _pw, ...safeCard } = primaryCard;
    void _pw;

    return NextResponse.json({
      card: safeCard,
      sharePath: `/c/${primaryCard.slug}`,
      bulkPaths,
    }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Invalid card payload" }, { status: 400 });
  }
}
