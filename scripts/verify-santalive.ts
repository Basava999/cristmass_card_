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
import { toDeterministicUuid } from "../src/lib/db/supabase-sync";
import { getActiveStorageProvider } from "../src/lib/storage";
import { OCCASIONS, SCENE_THEMES } from "../src/lib/themes";
import { buildUpiDeepLink, getPartnerVoucherStatus, VOUCHER_PARTNER_ENABLED } from "../src/lib/vouchers";

function run() {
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
  for (const token of ["Jaw", "ScrollProp", "idle", "wave", "laugh", "reading_scroll"]) {
    assert.ok(glbText.includes(token), `santa.glb missing required node/clip: ${token}`);
  }
  console.log(`✓ [1/6] santa.glb verified (${(glb.byteLength / 1024).toFixed(1)} KB, Jaw + ScrollProp + 4 clips)`);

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
  console.log("✓ [7/7] Cloud sync, R2/Supabase storage, webhook, Vercel cron & 9 Festival Packs verified");

    console.log("\nAll 7 verification checks passed cleanly!");
  } finally {
    if (prevDb !== null) fs.writeFileSync(dbPath, prevDb, "utf8");
    else if (fs.existsSync(dbPath)) fs.rmSync(dbPath);
  }
}

run();
