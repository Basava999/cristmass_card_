export type OccasionId =
  | "christmas_party"
  | "christmas_wish"
  | "new_year"
  | "gift"
  | "diwali"
  | "pongal"
  | "eid"
  | "birthday"
  | "wedding";

export type ThemeId =
  | "snowy-village"
  | "cozy-fireplace"
  | "north-pole-workshop"
  | "starry-sleigh-night"
  | "golden-luxe";

export type PlanId = "free" | "basic" | "premium" | "business";
export type SurpriseMode = "none" | "tap" | "shake" | "scratch";
export type MusicTrackId =
  | "jingle-joy"
  | "silent-starlight"
  | "wish-magic"
  | "fireside-cocoa"
  | "golden-waltz";

export interface MediaAssetItem {
  id: string;
  kind: "photo" | "video" | "voice" | "logo";
  url: string;
  caption?: string;
}

export interface GiftRevealConfig {
  enabled: boolean;
  mode: "upi_gift" | "partner_voucher";
  upiId?: string;
  payeeName?: string;
  amountInr?: number;
  wishlistUrl?: string;
  voucherBrand?: string;
  voucherCode?: string;
  voucherNote?: string;
}

export interface CardContent {
  occasion: OccasionId;
  theme: ThemeId;
  title: string;
  /** Sanitized HTML subset (<b>, <i>, <u>, <br>, <mark>, <span>) */
  messageHtml: string;
  /** Plain text for Santa TTS, scroll captions & OG summary */
  messagePlain: string;
  senderName: string;
  recipientName: string;
  eventDateTime?: string;
  timezone?: string;
  venueName?: string;
  addressText?: string;
  lat?: number;
  lng?: number;
  dressCode?: string;
  rsvpEnabled: boolean;
  musicTrack: MusicTrackId;
  voiceUrl?: string;
  voiceCaptions?: string;
  media: MediaAssetItem[];
  surpriseMode: SurpriseMode;
  unlockAtIso?: string;
  gift: GiftRevealConfig;
  customBrandName?: string;
  customLogoUrl?: string;
}

export interface CardRecord {
  id: string;
  ownerId: string;
  slug: string;
  theme: ThemeId;
  plan: PlanId;
  status: "draft" | "published" | "reported" | "removed" | "expired";
  passwordHash?: string | null;
  content: CardContent;
  expiresAt: string;
  viewsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  referralCode: string;
  referredBy?: string;
  referralCredits: number;
  createdAt: string;
}

export interface RsvpRecord {
  id: string;
  cardId: string;
  guestName: string;
  status: "yes" | "maybe" | "no";
  attendeeCount: number;
  note: string;
  createdAt: string;
}

export interface ReplyRecord {
  id: string;
  cardId: string;
  guestName: string;
  message: string;
  createdAt: string;
}

export interface OrderRecord {
  id: string;
  userId: string;
  cardId?: string;
  plan: PlanId;
  amountInr: number;
  discountInr: number;
  couponCode?: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  status: "created" | "paid" | "failed" | "refunded";
  createdAt: string;
}

export interface CouponRecord {
  code: string;
  discountPercent: number;
  active: boolean;
  maxUses: number;
  uses: number;
}

export interface AnalyticsEventRecord {
  id: string;
  cardId?: string;
  slug: string;
  eventType: string;
  qualityTier?: string;
  inAppBrowser?: string;
  createdAt: string;
}

export interface AbuseReportRecord {
  id: string;
  cardId: string;
  reason: string;
  createdAt: string;
}

export interface PlanConfig {
  id: PlanId;
  name: string;
  priceInr: number;
  durationDays: number;
  watermark: boolean;
  lite3DOnly: boolean;
  allowsVoiceAndMusic: boolean;
  allowsRsvp: boolean;
  allowsCustomBranding: boolean;
  maxMedia: number;
  badge: string;
  features: string[];
}
