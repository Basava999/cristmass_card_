# SantaLive Commercial Launch Checklist (`LAUNCH_CHECKLIST.md`)

Complete every step below before switching from local/sandbox mode to paid public traffic:

## 1. Infrastructure & Environment Variables
- [ ] Provision production **Supabase** project and execute [`supabase/migrations/0001_santalive_schema.sql`](supabase/migrations/0001_santalive_schema.sql).
- [ ] Configure public media storage bucket (`Cloudflare R2` or `Supabase Storage`) and set `R2_BUCKET`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_PUBLIC_URL` in Vercel environment variables.
- [ ] Configure `ADMIN_SECRET` so `PATCH /api/pricing` cannot be modified publicly without the `x-admin-secret` header.
- [ ] Configure `CRON_SECRET` and schedule Vercel Cron (daily) calling `GET /api/cron/cleanup` with `Authorization: Bearer $CRON_SECRET`.
- [ ] Set `NEXT_PUBLIC_APP_URL=https://santalive.app` for accurate Open Graph metadata & QR share links.

## 2. Payments (Razorpay UPI + Cards)
- [ ] Complete Razorpay Merchant KYC for digital greeting cards / software SaaS.
- [ ] Set live `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (do NOT expose secret to `NEXT_PUBLIC_*`).
- [ ] Configure Razorpay Webhook (`payment.captured`, `refund.processed`) and verify HMAC signatures in production logs.
- [ ] Run a real ₹1 / ₹49 UPI test purchase on Android Chrome & GPay/PhonePe.

## 3. Gift Cards & Regulatory Guardrails
- [ ] Confirm `NEXT_PUBLIC_ENABLE_VOUCHER_PARTNER=false` until merchant contract + KYC with Xoxoday/Plum/Pine Labs is live.
- [ ] Verify Phase 2 UPI Gift Box (`upi://pay?...`) deep links open GPay/PhonePe cleanly on Android.

## 4. Mobile & In-App Browser QA
- [ ] Test shared `/c/snowy-party` and `/c/secret-gift` inside **WhatsApp Android** and **Instagram iOS/Android** in-app browsers over 4G throttling.
- [ ] Confirm one-tap audio unlock starts sleigh bells & music cleanly after guest tap.
- [ ] Test `?tier=low` and `?tier=fallback2d` URLs to confirm low-end GPUs & WebGL-blocked browsers render crisp interactive fallback cards.
- [ ] Verify WhatsApp link preview displays the 1200×630 card from `/api/og/[slug]`.

## 5. Legal & Privacy Sign-Off (India DPDP Act 2023 + GDPR)
- [ ] Have qualified legal counsel review `/legal/privacy`, `/legal/terms`, and `/legal/refunds` and add your legal entity name, registered address, and Grievance Officer contact.
- [ ] Optionally wire FFmpeg / Remotion server worker if offering high-volume H.264 server MP4 Story rendering beyond in-browser MediaRecorder capture.
