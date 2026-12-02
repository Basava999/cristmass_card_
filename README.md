# SantaLive — Cinematic 3D Greeting & Invitation Cards for WhatsApp & Instagram

**SantaLive** is a mobile-first, 4G-optimized Next.js + React Three Fiber product where anyone designs a live 3D Christmas / Holiday / Celebration card in minutes and shares a short link (`/c/[slug]`) with rich dynamic Open Graph previews on WhatsApp & Instagram.

## Core Architecture
- **Landing (`/`)**: Dynamically lazy-loaded interactive 3D Snow-Globe (`108 kB` First Load JS), 3 curated sample cards (`/c/snowy-party`, `/c/warm-wish`, `/c/secret-gift`), INR pricing tiers, and year-round Festival Template Packs (Diwali, Pongal, Eid, Birthday, Wedding).
- **Creator Studio (`/create`)**: No-login real-time 3D preview supporting all 5 themes (`snowy-village`, `cozy-fireplace`, `north-pole-workshop`, `starry-sleigh-night`, `golden-luxe`), rich text + multi-language AI writer (English, Hindi, Kannada, Tamil, Telugu), 5 procedural music tracks, 30s voice recorder + captions, up to 5 photo/video ornaments, Nominatim place search + map pins + QR, surprise unlock modes (`none`/`tap`/`shake`/`scratch` + countdown), password lock, and UPI/partner gift reveal.
- **Recipient Experience (`/c/[slug]`)**: One-tap WhatsApp/Instagram audio unlock, 5-second GSAP moonlit sleigh intro, original `190.8 KB` rigged GLB Santa (`public/models/santa.glb`) with 4 animations (`idle`, `wave`, `laugh`, `reading_scroll`) & lip-sync `Jaw` bone, interactive gift box, photo ornaments, adaptive quality tiers (`high`/`medium`/`low`/`fallback2d`), interactive 2D parallax fallback, RSVP drawer, and Reply Wishes.
- **Monetization & Sender Dashboard (`/dashboard`, `/dashboard/[cardId]`, `/admin/pricing`)**: INR/UPI Razorpay checkout + local Test UPI Sandbox, editable plan tiers, promo coupons (`SANTA50`, `FESTIVE20`, `FIRSTFREE`), Give-1-Get-1 referrals, Business bulk pack link minting (up to 50 links), CSV RSVP export, inline live editor, and in-browser 9:16 Story video recorder (`StoryVideoExporter`).

## Quickstart

```bash
npm install
node scripts/build-santa-glb.mjs   # Optional: regenerates public/models/santa.glb
npm run dev
```

Open `http://localhost:3000`. All features run out-of-the-box using the seeded `.data/santalive-db.json` store and Test UPI Sandbox when paid external keys are unset. Copy `.env.example` to `.env.local` to plug in live Supabase, Razorpay, Cloudflare R2, Maps, or LLM keys.

## Verification Scripts

```bash
npx tsx scripts/verify-santalive.ts
npm run lint
npx tsc --noEmit
npm run build
```

## Key Routes
- `/` — Landing + 3D snow globe demo + pricing
- `/create` — Zero-login Creator Studio
- `/c/snowy-party`, `/c/warm-wish`, `/c/secret-gift` — Pre-seeded live sample cards (append `?debug=1` or `?tier=fallback2d` to inspect quality telemetry & 2D fallback)
- `/dashboard` & `/dashboard/[cardId]` — Sender management, RSVPs + CSV, replies & 9:16 Story Video export
- `/admin/pricing` — Live INR plan & coupon management
- `/legal/privacy`, `/legal/terms`, `/legal/refunds` — DPDP Act 2023 + GDPR legal templates
