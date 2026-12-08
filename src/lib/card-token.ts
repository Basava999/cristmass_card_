import type { CardContent, CardRecord, PlanId, ThemeId } from "./types";

interface StatelessCardPayload {
  v: 1;
  o: CardContent["occasion"];
  th: ThemeId;
  pl: PlanId;
  t: string;
  mh: string;
  mp: string;
  sn: string;
  rn: string;
  dt?: string;
  tz?: string;
  vn?: string;
  ad?: string;
  la?: number;
  ln?: number;
  dc?: string;
  mu: CardContent["musicTrack"];
  sm: CardContent["surpriseMode"];
  gf: CardContent["gift"];
  bn?: string;
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  const b64 = typeof btoa === "function" ? btoa(bin) : Buffer.from(bytes).toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(token: string): string | null {
  try {
    let b64 = token.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) b64 += "=";
    if (typeof atob === "function") {
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return new TextDecoder().decode(bytes);
    }
    return Buffer.from(b64, "base64").toString("utf8");
  } catch {
    return null;
  }
}

export function encodeStatelessCardToken(
  content: CardContent,
  theme: ThemeId,
  plan: PlanId = "premium"
): string {
  const compact: StatelessCardPayload = {
    v: 1,
    o: content.occasion,
    th: theme,
    pl: plan,
    t: content.title.slice(0, 90),
    mh: (content.messageHtml || content.messagePlain).slice(0, 700),
    mp: content.messagePlain.slice(0, 500),
    sn: content.senderName.slice(0, 60),
    rn: content.recipientName.slice(0, 60),
    dt: content.eventDateTime,
    tz: content.timezone,
    vn: content.venueName?.slice(0, 90),
    ad: content.addressText?.slice(0, 200),
    la: content.lat,
    ln: content.lng,
    dc: content.dressCode?.slice(0, 70),
    mu: content.musicTrack,
    sm: content.surpriseMode,
    gf: content.gift,
    bn: content.customBrandName?.slice(0, 48),
  };
  return toBase64Url(JSON.stringify(compact));
}

export function decodeStatelessCardToken(token: string, slug = "shared"): CardRecord | null {
  if (!token || token.length > 4096) return null;
  const raw = fromBase64Url(token);
  if (!raw) return null;
  try {
    const p = JSON.parse(raw) as Partial<StatelessCardPayload>;
    if (p.v !== 1 || !p.t || !p.sn || !p.rn) return null;
    const now = new Date().toISOString();
    const content: CardContent = {
      occasion: p.o || "christmas_wish",
      theme: p.th || "snowy-village",
      title: String(p.t).slice(0, 90),
      messageHtml: String(p.mh || p.mp || "").slice(0, 700),
      messagePlain: String(p.mp || p.mh || "").replace(/<[^>]*>/g, "").slice(0, 500),
      senderName: String(p.sn).slice(0, 60),
      recipientName: String(p.rn).slice(0, 60),
      eventDateTime: p.dt,
      timezone: p.tz || "Asia/Kolkata",
      venueName: p.vn,
      addressText: p.ad,
      lat: typeof p.la === "number" ? p.la : undefined,
      lng: typeof p.ln === "number" ? p.ln : undefined,
      dressCode: p.dc,
      rsvpEnabled: true,
      musicTrack: p.mu || "jingle-joy",
      voiceCaptions: String(p.mp || "").slice(0, 450),
      media: [],
      surpriseMode: p.sm || "tap",
      gift: p.gf || { enabled: false, mode: "upi_gift" },
      customBrandName: p.bn ? String(p.bn).slice(0, 48) : undefined,
    };
    return {
      id: `tk-${slug}`,
      ownerId: "stateless",
      slug,
      theme: content.theme,
      plan: p.pl || "premium",
      status: "published",
      passwordHash: null,
      content,
      expiresAt: new Date(Date.now() + 90 * 86_400_000).toISOString(),
      viewsCount: 1,
      createdAt: now,
      updatedAt: now,
    };
  } catch {
    return null;
  }
}
