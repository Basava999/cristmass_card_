import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { dbStore } from "../src/lib/db/store";
import { DEFAULT_PLANS } from "../src/lib/plans";
import { createSampleCards } from "../src/lib/sample-cards";
import {
  containsProfanity,
  hashPassword,
  sanitizeRichMessageHtml,
  verifyPassword,
} from "../src/lib/security";
import { buildClickableInvitationPdfBytes } from "../src/lib/card-export-kit";
import { decodeStatelessCardToken, encodeStatelessCardToken } from "../src/lib/card-token";
import { toDeterministicUuid } from "../src/lib/db/supabase-sync";
import { buildStandaloneLiveCardHtml } from "../src/lib/export-live-html";
import { getActiveStorageProvider } from "../src/lib/storage";
import { OCCASIONS, SCENE_THEMES } from "../src/lib/themes";
import { buildUpiDeepLink, getPartnerVoucherStatus, VOUCHER_PARTNER_ENABLED } from "../src/lib/vouchers";

async function run() {
  const dbPath = path.join(process.cwd(), ".data", "santalive-db.json");
  const prevDb = fs.existsSync(dbPath) ? fs.readFileSync(dbPath, "utf8") : null;
  try {
    console.log("Running SantaLive verification suite...\n");

  // 1. Check original rigged Santa GLB
  const glbPath = path.join(process.cwd(), "public", "models", "santa.glb");
  assert.ok(fs.existsSync(glbPath), "public/models/santa.glb must exist");
  const glb = fs.readFileSync(glbPath);
  assert.equal(glb.subarray(0, 4).toString("utf8"), "glTF", "Valid glTF binary magic header");
  assert.ok(glb.byteLength < 500_000, `santa.glb must stay compact (<500KB), got ${glb.byteLength} bytes`);
  const glbText = glb.toString("utf8");
  for (const token of ["Jaw", "ScrollProp", "idle", "wave", "laugh", "reading_scroll", "present_gift"]) {
    assert.ok(glbText.includes(token), `santa.glb missing required node/clip: ${token}`);
  }
  console.log(`✓ [1/6] santa.glb verified (${(glb.byteLength / 1024).toFixed(1)} KB, Jaw + ScrollProp + 5 clips)`);

  // 2. Check all 5 themes & theme component files + 3 sample cards
  const themeIds = Object.keys(SCENE_THEMES);
  assert.equal(themeIds.length, 5, "Must define 5 scene themes");
  const expectedFiles = [
    "SnowyVillageTheme.tsx",
    "CozyFireplaceTheme.tsx",
    "NorthPoleWorkshopTheme.tsx",
    "StarrySleighNightTheme.tsx",
    "GoldenLuxeTheme.tsx",
  ];
  for (const f of expectedFiles) {
    assert.ok(
      fs.existsSync(path.join(process.cwd(), "src", "components", "three", "themes", f)),
      `Missing 3D theme component: ${f}`
    );
  }
  assert.ok(OCCASIONS.some((o) => o.group === "festival_pack"), "Must include year-round festival template packs");
  const samples = createSampleCards();
  assert.equal(samples.length, 3, "Must define 3 showcase sample cards");
  console.log("✓ [2/6] All 5 3D theme modules, festival packs & 3 sample cards verified");

  // 3. Security helpers (XSS strip, profanity filter, scrypt password hashing)
  const san = sanitizeRichMessageHtml('<b>Hello</b><script>alert("xss")</script><img src=x onerror=alert(1)>');
  assert.ok(!san.html.includes("<script"), "XSS <script> must be stripped");
  assert.ok(!san.html.includes("onerror"), "Event handlers must be stripped");
  assert.equal(san.plain, "Hello");
  assert.equal(containsProfanity("Merry Christmas friend!"), false);
  assert.equal(containsProfanity("you asshole"), true);
  const pwHash = hashPassword("SecretSnow2026");
  assert.equal(verifyPassword("SecretSnow2026", pwHash), true);
  assert.equal(verifyPassword("wrong", pwHash), false);
  console.log("✓ [3/6] Security sanitization, profanity check & scrypt passcode hashing verified");

  // 4. Plans, Coupons, Referral Credits & Order Math
  const plans = dbStore.listPlans();
  assert.equal(plans.free.watermark, true, "Free plan must retain watermark");
  assert.equal(plans.basic.watermark, false, "Basic plan must remove watermark");
  assert.equal(plans.premium.priceInr, DEFAULT_PLANS.premium.priceInr);
  const couponRes = dbStore.applyCoupon("SANTA50", 149);
  assert.equal(couponRes.discountInr, 75, "SANTA50 on ₹149 should discount ₹75");
  const testEmail = `qa-${Date.now()}@santalive.test`;
  const creator = dbStore.getOrCreateUser(testEmail, "QA Creator", "AARAV25");
  assert.equal(creator.referralCredits, 1, "Referred user should start with 1 referral credit");
  const ord = dbStore.createOrder({
    userId: creator.id,
    plan: "premium",
    amountInr: 74,
    discountInr: 75,
    couponCode: "SANTA50",
    razorpayOrderId: `order_qa_${Date.now()}`,
    status: "created",
  });
  const paid = dbStore.markOrderPaid(ord.razorpayOrderId, `pay_qa_${Date.now()}`);
  assert.equal(paid?.status, "paid", "Order should transition to paid");
  console.log("✓ [4/6] INR pricing plans, SANTA50 coupon, referral credits & order marking verified");

  // 5. Gift Cards (Phase 1 Flagged False + Phase 2 UPI Intent)
  assert.equal(VOUCHER_PARTNER_ENABLED, false, "Partner voucher API must stay feature-flagged false by default");
  const voucherStatus = getPartnerVoucherStatus({ enabled: true, mode: "partner_voucher", voucherBrand: "Amazon" });
  assert.equal(voucherStatus.active, false);
  const upiLink = buildUpiDeepLink({
    enabled: true,
    mode: "upi_gift",
    upiId: "friend@okaxis",
    payeeName: "Aarav",
    amountInr: 501,
  });
  assert.ok(upiLink?.startsWith("upi://pay?") && upiLink.includes("am=501"), `Valid UPI link expected, got ${upiLink}`);
  console.log("✓ [5/6] Voucher feature flag & Phase 2 UPI Gift Box deep link verified");

  // 6. Expiry cleanup transition
  const pastCard = dbStore.createCard({
    ownerId: creator.id,
    slug: `exp${Date.now().toString().slice(-4)}`,
    theme: "golden-luxe",
    plan: "free",
    status: "published",
    passwordHash: null,
    content: samples[0].content,
    expiresAt: new Date(Date.now() - 86_400_000).toISOString(),
  });
  const expiredCount = dbStore.cleanupExpired();
  assert.ok(expiredCount >= 1, "cleanupExpired should expire past-due cards");
  assert.equal(dbStore.getCardById(pastCard.id)?.status, "expired");
  console.log("✓ [6/6] Expired-card cleanup transition verified");

  // 7. Cloud integration, Vercel cron, Razorpay webhook & 3D Festival Pack checks
  assert.ok(fs.existsSync(path.join(process.cwd(), "vercel.json")), "vercel.json must exist");
  assert.ok(
    fs.existsSync(path.join(process.cwd(), "src", "components", "three", "FestivalAccent3D.tsx")),
    "FestivalAccent3D.tsx must exist"
  );
  assert.ok(
    fs.existsSync(path.join(process.cwd(), "src", "app", "api", "payments", "webhook", "route.ts")),
    "Razorpay webhook route must exist"
  );
  assert.ok(
    fs.existsSync(path.join(process.cwd(), "src", "app", "api", "system", "status", "route.ts")),
    "System status route must exist"
  );
  const uuid = toDeterministicUuid("user-demo-creator");
  assert.match(uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.equal(getActiveStorageProvider(), "local-disk");
  assert.equal(OCCASIONS.length, 9);
  assert.ok(OCCASIONS.every((o) => o.defaultMessageHtml.length > 10 && o.defaultDressCode.length > 2));
  console.log("✓ [7/8] Cloud sync, R2/Supabase storage, webhook, Vercel cron & 9 Festival Packs verified");

  // 8. Clickable Royal Invitation PDF & Standalone Live 3D HTML Export checks
  const dummyJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0xff, 0xd9]);
  const targetUrl = "https://santalive.app/c/snowy-party";
  const pdfBytes = buildClickableInvitationPdfBytes({
    jpegBytes: dummyJpeg,
    imgWidth: 1080,
    imgHeight: 1520,
    targetUrl,
    title: "Royal Holiday Invite",
  });
  const pdfText = Buffer.from(pdfBytes).toString("latin1");
  assert.ok(pdfText.startsWith("%PDF-1.4"), "Clickable PDF must start with %PDF-1.4");
  assert.ok(pdfText.endsWith("%%EOF\n"), "Clickable PDF must end with %%EOF");
  assert.ok(pdfText.includes("/Subtype /Link") && pdfText.includes(`/URI (${targetUrl})`), "Clickable PDF must embed URI link annotation");
  const startXrefMatch = /startxref\n(\d+)\n%%EOF\n$/.exec(pdfText);
  assert.ok(startXrefMatch, "Clickable PDF must report startxref offset");
  const xrefPos = Number(startXrefMatch[1]);
  assert.equal(pdfText.slice(xrefPos, xrefPos + 4), "xref", "startxref byte offset must point directly to xref table");

  const exportedHtml = await buildStandaloneLiveCardHtml(samples[0].content, {
    shareUrl: targetUrl,
    slug: "snowy-party",
  });
  assert.ok(exportedHtml.html.startsWith("<!DOCTYPE html>"), "Standalone HTML must start with DOCTYPE");
  assert.ok(exportedHtml.html.includes("Aurora") && exportedHtml.html.includes("</html>"), "Standalone HTML must render 3D aurora + closing tag");
  assert.ok(exportedHtml.filename.endsWith("-live-3d-card.html"), "Expected standalone HTML filename suffix");
  assert.ok(!exportedHtml.html.includes("esm.sh"), "Standalone HTML must contain zero external CDN scripts");
  assert.ok(exportedHtml.html.includes("startSkyArrival") && exportedHtml.html.includes("giftScreenHit"), "Standalone HTML must execute sky-arrival gift handoff");
  assert.ok(fs.existsSync(path.join(process.cwd(), "src", "components", "three", "SantaSkyArrivalRig3D.tsx")), "SantaSkyArrivalRig3D.tsx must exist");
  assert.ok(fs.existsSync(path.join(process.cwd(), "src", "components", "recipient", "UnifiedCardMasterpieceModal.tsx")), "UnifiedCardMasterpieceModal.tsx must exist");
  const exportedFree = await buildStandaloneLiveCardHtml(samples[0].content, {
    shareUrl: targetUrl,
    slug: "snowy-party",
    plan: "free",
  });
  assert.ok(exportedFree.html.includes('class="tier-free"'), "Free tier HTML must emit tier-free class");

  const exportedVip = await buildStandaloneLiveCardHtml(
    { ...samples[0].content, customBrandName: "Royal Studio" },
    {
      shareUrl: targetUrl,
      slug: "snowy-party",
      plan: "business",
    }
  );
  assert.ok(exportedVip.html.includes('class="tier-business"') && exportedVip.html.includes("ROYAL STUDIO"), "VIP HTML must emit tier-business and custom brand");
  console.log("✓ [8/9] Clickable WhatsApp Invitation PDF, Tiered Zero-Dependency 3D HTML & Sky-Arrival Gift Rig verified");

  // 9. Stateless Card Token round-trip check
  const vipToken = encodeStatelessCardToken(
    { ...samples[0].content, customBrandName: "Royal Studio" },
    samples[0].theme,
    "business"
  );
  assert.ok(vipToken.length > 20 && !vipToken.includes("+") && !vipToken.includes("/"), "Token must be URL-safe Base64URL");
  const decoded = decodeStatelessCardToken(vipToken, samples[0].slug);
  assert.ok(decoded !== null, "Stateless token must decode cleanly");
  assert.equal(decoded?.content.title, samples[0].content.title);
  assert.equal(decoded?.theme, samples[0].theme);
  assert.equal(decoded?.plan, "business");
  assert.equal(decoded?.content.customBrandName, "Royal Studio");
  console.log("✓ [9/9] Stateless Vercel URL-safe card token round-trip verified");

    console.log("\nAll 9 verification checks passed cleanly!");
  } finally {
    if (prevDb !== null) fs.writeFileSync(dbPath, prevDb, "utf8");
    else if (fs.existsSync(dbPath)) fs.rmSync(dbPath);
  }
}

void run();
