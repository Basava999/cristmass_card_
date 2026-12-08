import QRCode from "qrcode";
import { sanitizeRichMessageHtml } from "./security";
import { SCENE_THEMES } from "./themes";
import type { CardContent, PlanId } from "./types";

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeJson(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * Generates a 100% self-contained, zero-external-script `.html` card:
 * 1. Royal 3D tilting envelope ("Look Up & Watch Santa Arrive")
 * 2. Smooth 3.8s sky-descent animation where Santa's sleigh + 3 reindeer + Rudolph + stardust ribbon
 *    swoop down from the glowing moon, touch down with a golden snow shockwave, and present a
 *    glowing clickable 3D Gift Box & Wax-Sealed Card right in center frame
 * 3. Tapping Santa's Gift triggers 5 rocket fireworks and opens the Unified Couture Card & Event Pass
 */
export async function buildStandaloneLiveCardHtml(
  content: CardContent,
  opts?: { shareUrl?: string; slug?: string; plan?: PlanId }
): Promise<{ html: string; filename: string }> {
  const plan: PlanId = opts?.plan || "premium";
  const theme = SCENE_THEMES[content.theme] || SCENE_THEMES["snowy-village"];
  const safeMsg = sanitizeRichMessageHtml(content.messageHtml || content.messagePlain);

  const shareUrl = opts?.shareUrl || "";
  const slug =
    opts?.slug ||
    content.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 36) ||
    "santalive-card";

  let qrSvg = "";
  if (shareUrl) {
    try {
      qrSvg = await QRCode.toString(shareUrl, {
        type: "svg",
        width: 180,
        margin: 2,
        color: { dark: "#070b1a", light: "#fffcf2" },
      });
    } catch {
      qrSvg = "";
    }
  }

  const mapsHref =
    content.lat != null && content.lng != null
      ? `https://www.google.com/maps/search/?api=1&query=${content.lat},${content.lng}`
      : content.addressText
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(content.addressText)}`
        : "";

  let ogMeta = "";
  if (shareUrl && /^https?:\/\//i.test(shareUrl)) {
    const origin = new URL(shareUrl).origin;
    const ogImg = `${origin}/api/og/${encodeURIComponent(slug)}`;
    ogMeta = `
<meta property="og:type" content="website" />
<meta property="og:title" content="${escapeHtml(content.title)}" />
<meta property="og:description" content="For ${escapeHtml(content.recipientName)} from ${escapeHtml(content.senderName)} · Open Live 3D Experience" />
<meta property="og:image" content="${escapeHtml(ogImg)}" />`;
  }

  const starSeeds: [number, number, number, number, string][] = [];
  const palette = ["#fff8e7", "#cfe6ff", "#ffe7ba", "#fbcfe8", theme.accentHex];
  for (let i = 0; i < 420; i++) {
    const th = ((i * 1.6180339) % 1) * Math.PI * 2;
    const el = 0.05 + (((i * 0.754877) % 1) * 1.25);
    const x = Math.round(Math.cos(el) * Math.sin(th) * 1000) / 1000;
    const y = Math.round(Math.sin(el) * 1000) / 1000;
    const z = Math.round(-Math.cos(el) * Math.cos(th) * 1000) / 1000;
    const r = Math.round((0.9 + (i % 4) * 0.45) * 10) / 10;
    starSeeds.push([x, y, z, r, palette[i % palette.length]]);
  }

  const payload = {
    title: content.title,
    recipientName: content.recipientName,
    senderName: content.senderName,
    occasion: content.occasion,
    plan,
    accentHex: theme.accentHex,
    skyTop: theme.skyTop,
    skyBottom: theme.skyBottom,
    customBrandName: content.customBrandName || "",
    stars: starSeeds,
  };

  const isFreePlan = plan === "free";
  const isBasicPlan = plan === "basic";
  const isVipPlan = plan === "business";
  const vipBrand = escapeHtml((content.customBrandName || "ROYAL VIP EDITION").toUpperCase());
  const sealGlyph = isVipPlan ? "👑" : isBasicPlan ? "✧" : "✦";
  const openBtnLabel = isFreePlan
    ? "Open Free Preview →"
    : isBasicPlan
      ? "Watch Santa's Sleigh Arrive ✧"
      : isVipPlan
        ? "Unseal Royal VIP Sky Delivery 👑"
        : "Look Up & Watch Santa Arrive ✦";
  const flightLabel = isVipPlan
    ? "👑 Royal Guard 6-Reindeer Sleigh descending through the 24K Moon Portal…"
    : isBasicPlan
      ? "🛷 Santa's 2-Reindeer Sleigh is arriving with your card…"
      : "🛷 Santa is flying down from the moonlit sky with your gift…";
  const giftCtaLabel = isFreePlan
    ? "🎁 Open Gift & Read Message"
    : isBasicPlan
      ? "🎁 Tap Santa's Gift to Open Card ✧"
      : isVipPlan
        ? "👑 Unwrap Your Royal VIP Gift & Collector's Card ✦"
        : "🎁 Tap Santa's Glowing Gift & Card to Open ✦";
  const hudBadge = isFreePlan
    ? "✦ Made with SantaLive (Free Preview)"
    : isVipPlan
      ? `👑 Royal VIP · ${escapeHtml(content.customBrandName || content.senderName)}`
      : `✦ ${escapeHtml(content.senderName)} · 3D Card`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<meta name="theme-color" content="${escapeHtml(theme.skyTop)}" />
<title>${escapeHtml(content.title)} — SantaLive 3D Card</title>${ogMeta}
<style>
  :root{--top:${theme.skyTop};--bot:${theme.skyBottom};--acc:${theme.accentHex};}
  *{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
  html,body{height:100%;width:100%;background:#04060f;color:#fff;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow:hidden;overscroll-behavior:none;}
  canvas#stage{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab;}
  canvas#stage:active{cursor:grabbing;}

  /* Translucent Royal Envelope Gate */
  #env{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:16px;background:radial-gradient(circle at 50% 35%,rgba(12,18,40,.45),rgba(3,4,10,.86) 78%);backdrop-filter:blur(3px);transition:opacity .75s ease,transform .75s ease;}
  #env.hide{opacity:0;transform:scale(1.06);pointer-events:none;}
  .env-stage{perspective:1300px;width:100%;max-width:410px;}
  .card-shell{position:relative;border-radius:30px;border:1px solid rgba(253,230,138,.48);background:linear-gradient(160deg,var(--bot),#140915 58%,#06050c);padding:10px;box-shadow:0 32px 96px rgba(0,0,0,.9),0 0 54px rgba(251,191,36,.16);transform-style:preserve-3d;transition:transform .2s ease-out;overflow:hidden;}
  .flap{position:absolute;left:0;right:0;top:0;height:112px;z-index:4;pointer-events:none;background:linear-gradient(180deg,var(--bot),rgba(10,14,34,.92));clip-path:polygon(0 0,100% 0,50% 94%);border-top:2px solid rgba(253,230,138,.5);transform-origin:top center;transition:transform .76s cubic-bezier(.34,1.2,.4,1),opacity .6s ease;}
  .card-shell.opening .flap{transform:rotateX(-176deg);opacity:.15;}
  .card-inner{position:relative;z-index:5;border-radius:22px;border:1px solid rgba(253,230,138,.32);padding:52px 24px 28px;text-align:center;}
  .eyebrow{font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:var(--acc);font-weight:700;}
  h1{margin-top:10px;font-family:Georgia,"Times New Roman",serif;font-size:32px;line-height:1.14;color:#fff;}
  .rule{width:64px;height:1px;margin:14px auto;background:linear-gradient(90deg,transparent,rgba(253,230,138,.65),transparent);}
  .from{font-size:13px;color:rgba(255,255,255,.78);}
  .seal{margin:22px auto 0;width:76px;height:76px;border-radius:999px;border:2px solid #fef3c7;background:radial-gradient(circle at 30% 30%,#fff8d1,#f5c451 50%,#92400e);color:#1c1104;font-size:28px;font-weight:700;cursor:pointer;box-shadow:0 0 42px rgba(251,191,36,.6);}
  .btn-main{margin-top:16px;width:100%;min-height:48px;border-radius:999px;border:none;background:linear-gradient(90deg,#fef3c7,#fcd34d,#f59e0b);color:#090d16;font-weight:800;font-size:14px;cursor:pointer;box-shadow:0 0 28px rgba(251,191,36,.4);}

  /* Tiered Visual Escalation (.tier-free -> .tier-basic -> .tier-premium -> .tier-business) */
  body.tier-free .card-shell,body.tier-free .modal-card{border:1px solid rgba(255,255,255,.16);background:#0b101d;box-shadow:0 16px 40px rgba(0,0,0,.65);}
  body.tier-free .flap,body.tier-free .seal{display:none;}
  body.tier-free .card-inner{border-color:rgba(255,255,255,.1);padding:28px 22px;}
  body.tier-free .btn-main,body.tier-free .gift-cta{background:#f8fafc;color:#090d16;box-shadow:none;animation:none;border:none;}
  body.tier-basic .card-shell{border-color:rgba(226,232,240,.42);box-shadow:0 24px 68px rgba(0,0,0,.85);}
  body.tier-basic .seal{width:64px;height:64px;font-size:22px;background:radial-gradient(circle at 30% 30%,#f8fafc,#cbd5e1 55%,#64748b);border-color:#e2e8f0;box-shadow:0 0 22px rgba(203,213,225,.35);}
  body.tier-premium .card-shell::after,body.tier-business .card-shell::after{content:"";position:absolute;top:0;bottom:0;left:-45%;width:35%;background:linear-gradient(90deg,transparent,rgba(254,243,199,.18),transparent);transform:skewX(-22deg);animation:foilSweep 4.2s ease-in-out infinite;pointer-events:none;z-index:6;}
  @keyframes foilSweep{0%{left:-45%}45%,100%{left:135%}}
  body.tier-business .card-shell{border:2px solid rgba(253,224,71,.88);background:radial-gradient(circle at top,#45101f 0%,var(--bot) 48%,#07050c 100%);box-shadow:0 34px 110px rgba(0,0,0,.95),0 0 74px rgba(251,191,36,.36);}
  body.tier-business .card-inner{border:1.5px solid rgba(253,224,71,.62);box-shadow:inset 0 0 34px rgba(251,191,36,.15);}
  body.tier-business .seal{width:84px;height:84px;border:2px solid #fef9c3;background:radial-gradient(circle at 30% 25%,#fffbeb,#fde047 45%,#b45309);box-shadow:0 0 54px rgba(253,224,71,.78);}
  body.tier-business .modal-card{border:2px solid rgba(253,224,71,.85);background:radial-gradient(circle at top,rgba(251,191,36,.26),#140914 50%,#07050c 100%);box-shadow:0 36px 120px rgba(0,0,0,.95),0 0 75px rgba(251,191,36,.32);}
  .vip-pill{display:inline-block;margin-bottom:8px;padding:4px 12px;border-radius:999px;border:1px solid rgba(253,224,71,.65);background:rgba(251,191,36,.18);color:#fef08a;font-size:10px;font-weight:800;letter-spacing:.22em;}

  /* Flight & Interactive Gift Prompt */
  .hud-top{position:fixed;top:12px;left:12px;right:12px;z-index:20;display:flex;justify-content:space-between;pointer-events:none;}
  .pill{pointer-events:auto;border-radius:999px;border:1px solid rgba(253,230,138,.38);background:rgba(5,7,15,.68);color:#fef3c7;padding:8px 14px;font-size:12px;backdrop-filter:blur(10px);cursor:pointer;text-decoration:none;}
  .flight-note{position:fixed;top:58px;left:50%;transform:translateX(-50%);z-index:20;display:none;border-radius:999px;border:1px solid rgba(253,230,138,.4);background:rgba(5,7,15,.72);padding:7px 16px;font-size:12px;color:#fef3c7;backdrop-filter:blur(10px);white-space:nowrap;}
  .flight-note.show{display:block;}
  .gift-cta-wrap{position:fixed;left:12px;right:12px;bottom:20px;z-index:22;display:none;flex-direction:column;align-items:center;gap:8px;}
  .gift-cta-wrap.show{display:flex;}
  .gift-cta{min-height:52px;padding:12px 26px;border-radius:999px;border:2px solid #fef3c7;background:linear-gradient(90deg,#fef3c7,#fcd34d,#f59e0b);color:#090d16;font-weight:800;font-size:14px;cursor:pointer;box-shadow:0 0 38px rgba(251,191,36,.68);animation:pulseBtn 1.8s ease-in-out infinite;}
  @keyframes pulseBtn{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
  .dock{position:fixed;left:0;right:0;bottom:14px;z-index:20;display:none;flex-wrap:wrap;justify-content:center;gap:8px;padding:0 12px;}
  .dock.show{display:flex;}

  /* Unified Couture Card & Invitation Modal */
  .modal{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.76);backdrop-filter:blur(10px);}
  .modal.show{display:flex;}
  .modal-card{width:100%;max-width:480px;border-radius:30px;border:1px solid rgba(253,230,138,.55);background:radial-gradient(circle at top,rgba(251,191,36,.16),rgba(13,10,20,.97) 55%);padding:24px;text-align:center;max-height:90vh;overflow:auto;box-shadow:0 28px 90px rgba(0,0,0,.9);}
  .msg-box{margin-top:14px;border-radius:18px;border:1px solid rgba(253,230,138,.28);background:rgba(0,0,0,.35);padding:16px;font-family:Georgia,serif;font-size:19px;line-height:1.55;color:#fffbeb;}
  .qr-wrap{margin:12px auto;width:160px;background:#fffcf2;padding:8px;border-radius:14px;}
  .qr-wrap svg{width:100%;height:auto;display:block;}
</style>
</head>
<body class="tier-${plan}">
<canvas id="stage"></canvas>

<div id="env">
  <div class="env-stage">
    <div class="card-shell" id="tiltCard">
      <div class="flap"></div>
      <div class="card-inner">
        ${isVipPlan ? `<div class="vip-pill">👑 ${vipBrand}</div>` : ""}
        <p class="eyebrow">${isFreePlan ? "SantaLive Free Preview" : isBasicPlan ? `✧ Delivery For ${escapeHtml(content.recipientName)} ✧` : `✦ Special 3D Sky Delivery · For ${escapeHtml(content.recipientName)}`}</p>
        <h1>${escapeHtml(content.title)}</h1>
        <div class="rule"></div>
        <p class="from">From <strong style="color:#fde68a">${escapeHtml(content.senderName)}</strong></p>
        <button type="button" class="seal" id="openBtnSeal" aria-label="Watch Santa arrive">${sealGlyph}</button>
        <button type="button" class="btn-main" id="openBtnMain">${openBtnLabel}</button>
      </div>
    </div>
  </div>
</div>

<div class="hud-top">
  <span class="pill">${hudBadge}</span>
  <button type="button" class="pill" id="muteBtn">${isFreePlan ? "✦ Static Lite" : "🔊 Music On"}</button>
</div>

<div class="flight-note" id="flightNote">${flightLabel}</div>

<div class="gift-cta-wrap" id="giftCtaWrap">
  <button type="button" class="gift-cta" id="giftCtaBtn">${giftCtaLabel}</button>
</div>

<div class="dock" id="dock">
  <button type="button" class="pill" id="dockCardBtn" style="background:var(--acc);color:#090d16;font-weight:700;">🎁 Open Card &amp; Event Pass</button>
  ${!isFreePlan ? `<button type="button" class="pill" id="fireworkBtn">✨ Fireworks</button>` : ""}
</div>

<div class="modal" id="detailsModal">
  <div class="modal-card">
    ${isVipPlan ? `<div class="vip-pill">👑 ${vipBrand}</div>` : ""}
    <p class="eyebrow">${isFreePlan ? `For ${escapeHtml(content.recipientName)}` : `✦ Unwrapped For ${escapeHtml(content.recipientName)} ✦`}</p>
    <h2 style="margin-top:8px;font-family:Georgia,serif;font-size:30px;">${escapeHtml(content.title)}</h2>
    <div class="msg-box">${safeMsg.html}</div>
    <p style="margin-top:10px;font-family:Georgia,serif;font-style:italic;color:#fde68a;">— With love, ${escapeHtml(content.senderName)}</p>
    ${isFreePlan ? `<p style="margin-top:8px;font-size:11px;color:rgba(255,255,255,.55);">Made with SantaLive · Free Preview Watermark</p>` : ""}

    ${(content.eventDateTime || content.venueName || content.addressText || content.dressCode) ? `
    <div style="margin-top:16px;border-radius:18px;border:1px solid rgba(255,255,255,.15);background:rgba(255,255,255,.04);padding:14px;text-align:left;font-size:13px;line-height:1.5;">
      <p class="eyebrow" style="font-size:10px;margin-bottom:6px;">Event Invitation Pass</p>
      ${content.eventDateTime ? `<p><strong style="color:#fde68a;">When:</strong> ${escapeHtml(content.eventDateTime.replace("T", " · "))}</p>` : ""}
      ${content.venueName ? `<p><strong style="color:#fde68a;">Venue:</strong> ${escapeHtml(content.venueName)}</p>` : ""}
      ${content.addressText ? `<p style="color:rgba(255,255,255,.75);">${escapeHtml(content.addressText)}</p>` : ""}
      ${content.dressCode ? `<p><strong style="color:#fde68a;">Dress Code:</strong> ${escapeHtml(content.dressCode)}</p>` : ""}
      ${mapsHref ? `<div style="margin-top:10px;"><a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer" class="pill" style="display:inline-block;background:var(--acc);color:#090d16;font-weight:700;">🗺 Open in Google Maps →</a></div>` : ""}
    </div>` : ""}

    ${qrSvg ? `<div class="qr-wrap">${qrSvg}</div>` : ""}
    ${shareUrl ? `<div style="margin-top:10px;"><a href="${escapeHtml(shareUrl)}" target="_blank" rel="noopener noreferrer" class="btn-main" style="display:flex;align-items:center;justify-content:center;text-decoration:none;">Confirm RSVP &amp; Photos Online →</a></div>` : ""}
    <button type="button" class="pill" id="closeModalBtn" style="margin-top:14px;">Back to 3D World</button>
  </div>
</div>

<script>
(function(){
  const DATA = ${safeJson(payload)};
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");
  const env = document.getElementById("env");
  const tiltCard = document.getElementById("tiltCard");
  const flightNote = document.getElementById("flightNote");
  const giftCtaWrap = document.getElementById("giftCtaWrap");
  const dock = document.getElementById("dock");
  const modal = document.getElementById("detailsModal");

  let muted = false;
  let audioCtx = null;
  let openAt = -1;
  let landed = false;
  let giftOpened = false;
  let burstAt = -10;
  let giftScreenHit = null;
  const sparks = [];
  const rockets = [];

  const cam = { yaw: 0, pitch: 0.24, fov: 72 };
  let drag = null;

  env.addEventListener("pointermove", function(e){
    if(DATA.plan === "free" || e.pointerType !== "mouse") return;
    const r = tiltCard.getBoundingClientRect();
    const rx = -((e.clientY - r.top) / r.height - 0.5) * (DATA.plan === "business" ? 15 : 11);
    const ry = ((e.clientX - r.left) / r.width - 0.5) * (DATA.plan === "business" ? 17 : 13);
    tiltCard.style.transform = "rotateX(" + rx + "deg) rotateY(" + ry + "deg)";
  });

  canvas.addEventListener("pointerdown", function(e){
    if(giftScreenHit && landed && !giftOpened){
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cx = e.clientX * dpr, cy = e.clientY * dpr;
      if(Math.hypot(cx - giftScreenHit.x, cy - giftScreenHit.y) <= giftScreenHit.r){
        unwrapGiftAndShowCard();
        return;
      }
    }
    drag = { x: e.clientX, y: e.clientY };
  });
  addEventListener("pointermove", function(e){
    if(!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    cam.yaw -= dx * 0.004;
    cam.pitch = Math.max(-0.2, Math.min(1.15, cam.pitch + dy * 0.0035));
    drag = { x: e.clientX, y: e.clientY };
  });
  addEventListener("pointerup", function(){ drag = null; });

  function playFestiveMusic(){
    if(muted) return;
    try{
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if(audioCtx.state === "suspended") audioCtx.resume();
      const notes = [659.25,659.25,659.25,0,659.25,659.25,659.25,0,659.25,783.99,523.25,587.33,659.25,0,698.46,698.46,698.46,698.46,698.46,659.25,659.25,659.25,587.33,587.33,659.25,587.33,783.99];
      let idx = 0;
      setInterval(function(){
        if(muted || !audioCtx) return;
        const f = notes[idx % notes.length]; idx++;
        if(!f) return;
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = "triangle"; o.frequency.value = f;
        g.gain.setValueAtTime(0.055, audioCtx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.34);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(); o.stop(audioCtx.currentTime + 0.36);
      }, 330);
    }catch(err){}
  }

  function launchFireworks(){
    burstAt = performance.now() / 1000;
    const shells = DATA.plan === "free" ? 0 : DATA.plan === "basic" ? 2 : DATA.plan === "business" ? 10 : 5;
    if(shells <= 0) return;
    const cols = ["#fde68a", "#fb7185", "#34f5c5", "#60a5fa", "#c084fc"];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = canvas.width, H = canvas.height;
    for(let k = 0; k < shells; k++){
      const lane = (k + 0.5) / shells;
      rockets.push({
        x: W * (0.12 + lane * 0.76), y: H * 0.85,
        tx: W * (0.12 + lane * 0.76 + (Math.random() - 0.5) * 0.08),
        ty: H * (0.14 + (k % 3) * 0.075),
        delay: k * 0.18, col: cols[k % cols.length], dpr: dpr
      });
    }
  }

  function explode(nx, ny, col, dpr){
    for(let i = 0; i < 64; i++){
      const a = Math.random() * 6.283, sp = (50 + Math.random() * 195) * dpr;
      sparks.push({ x: nx, y: ny, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, col: col, sz: (1.5 + Math.random() * 2.2) * dpr });
    }
  }

  function basis(yaw, pitch){
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw);
    const f = [sy * cp, sp, -cy * cp];
    const r = [cy, 0, sy];
    const u = [r[1]*f[2] - r[2]*f[1], r[2]*f[0] - r[0]*f[2], r[0]*f[1] - r[1]*f[0]];
    return { f: f, r: r, u: u };
  }

  function proj(dir, b, W, H, fovDeg){
    const z = dir[0]*b.f[0] + dir[1]*b.f[1] + dir[2]*b.f[2];
    if(z <= 0.06) return null;
    const x = dir[0]*b.r[0] + dir[1]*b.r[1] + dir[2]*b.r[2];
    const y = dir[0]*b.u[0] + dir[1]*b.u[1] + dir[2]*b.u[2];
    const s = 1 / Math.tan((fovDeg * Math.PI / 180) * 0.5);
    const aspect = W / H;
    return [(0.5 + (x / z) * s / aspect * 0.5) * W, (0.5 - (y / z) * s * 0.5) * H];
  }

  const titlePts = [];
  (function sampleHeadline(){
    const tc = document.createElement("canvas");
    tc.width = 900; tc.height = 180;
    const tctx = tc.getContext("2d");
    tctx.font = "bold 54px Georgia,serif";
    tctx.textAlign = "center"; tctx.textBaseline = "middle";
    tctx.fillStyle = "#fff";
    tctx.fillText(DATA.title.slice(0, 34), 450, 90, 840);
    const img = tctx.getImageData(0, 0, 900, 180).data;
    for(let y = 0; y < 180; y += 5){
      for(let x = 0; x < 900; x += 5){
        if(img[(y * 900 + x) * 4 + 3] > 120){
          titlePts.push({ tx: (x / 900 - 0.5) * 0.85, ty: 0.44 + (0.5 - y / 180) * 0.22, ox: (Math.random() - 0.5) * 1.6, oy: 0.3 + Math.random() * 0.7, seed: Math.random() });
        }
      }
    }
  })();

  const snow = Array.from({length: 140}, function(){
    return { x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, v: 0.04 + Math.random() * 0.08, ph: Math.random() * 6.28 };
  });

  function resize(){
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
  }
  resize(); addEventListener("resize", resize);

  function loop(nowMs){
    const t = nowMs / 1000;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = canvas.width, H = canvas.height;
    const b = basis(cam.yaw, cam.pitch);
    const burst = Math.max(0, 1 - (t - burstAt) / 3.2);

    // 1. Sky Dome
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, DATA.skyTop); bg.addColorStop(0.65, DATA.skyBottom); bg.addColorStop(1, "#050712");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // 2. Aurora (Premium & Royal VIP tiers)
    const ap = proj([0, 0.45, -0.89], b, W, H, cam.fov);
    if(ap && (DATA.plan === "premium" || DATA.plan === "business")){
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const mult = DATA.plan === "business" ? 1.35 : 1.0;
      for(let k = 0; k < 3; k++){
        const ox = Math.sin(t * (0.35 + k * 0.14) + k * 2) * W * 0.1;
        const oy = Math.cos(t * 0.28 + k) * H * 0.03;
        const ag = ctx.createRadialGradient(ap[0] + ox, ap[1] + oy, 10, ap[0] + ox, ap[1] + oy, W * (0.5 - k * 0.08));
        const a = (0.14 + burst * 0.14) * (1 - k * 0.2) * mult;
        ag.addColorStop(0, k === 0 ? "rgba(32,245,180," + a + ")" : k === 1 ? "rgba(56,189,248," + a + ")" : "rgba(253,230,138," + a + ")");
        ag.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = ag; ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }

    // 3. Stars
    for(let i = 0; i < DATA.stars.length; i++){
      const s = DATA.stars[i];
      const pt = proj([s[0], s[1], s[2]], b, W, H, cam.fov);
      if(!pt) continue;
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 2.5 + i);
      ctx.fillStyle = s[4];
      ctx.beginPath(); ctx.arc(pt[0], pt[1], s[3] * dpr, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4. Full Moon + Royal VIP 24K Golden Portal Rings
    const mp = proj([-0.24, 0.48, -0.84], b, W, H, cam.fov);
    if(mp){
      const mr = 38 * dpr;
      const mg = ctx.createRadialGradient(mp[0], mp[1], mr * 0.7, mp[0], mp[1], mr * (DATA.plan === "business" ? 4.8 : 3.8));
      mg.addColorStop(0, "rgba(255,244,214,.42)"); mg.addColorStop(1, "rgba(255,244,214,0)");
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mp[0], mp[1], mr * 4.8, 0, 6.283); ctx.fill();
      if(DATA.plan === "business"){
        ctx.save(); ctx.translate(mp[0], mp[1]); ctx.rotate(t * 0.35);
        ctx.strokeStyle = "rgba(253,230,138,.55)"; ctx.lineWidth = 2 * dpr;
        ctx.beginPath(); ctx.arc(0, 0, mr * 1.65, 0, 6.283); ctx.stroke();
        ctx.setLineDash([8 * dpr, 10 * dpr]);
        ctx.beginPath(); ctx.arc(0, 0, mr * 2.15, 0, 6.283); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#fff8dc"; ctx.beginPath(); ctx.arc(mp[0], mp[1], mr, 0, 6.283); ctx.fill();
    }

    // 4b. Animated Shooting Star / Comet Streaks (2 Premium, 5 Royal VIP)
    const cometCount = DATA.plan === "business" ? 5 : DATA.plan === "premium" ? 2 : 0;
    if(cometCount > 0){
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for(let c = 0; c < cometCount; c++){
        const per = 4.2 + c * 0.65;
        const cyc = ((t + c * 1.15) % per) / per;
        if(cyc < 0.3){
          const k = cyc / 0.3;
          const sx = W * (c % 2 === 0 ? 0.1 + k * 0.72 : 0.9 - k * 0.72);
          const sy = H * (0.12 + c * 0.05 + k * 0.16);
          const dir = c % 2 === 0 ? -1 : 1;
          const g = ctx.createLinearGradient(sx, sy, sx + dir * 70 * dpr, sy - 22 * dpr);
          g.addColorStop(0, "rgba(255,251,235," + (1 - k * 0.5) + ")");
          g.addColorStop(1, "rgba(253,230,138,0)");
          ctx.strokeStyle = g; ctx.lineWidth = (DATA.plan === "business" ? 3 : 2) * dpr;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + dir * 70 * dpr, sy - 22 * dpr); ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 5. Star-Swirl Written Title (Premium & Royal VIP)
    const prog = openAt < 0 ? 0.2 : Math.min(1, (t - openAt) / 2.6);
    const ease = prog * prog * (3 - 2 * prog);
    if(DATA.plan === "premium" || DATA.plan === "business"){
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for(let i = 0; i < titlePts.length; i++){
        const tp = titlePts[i];
        const d = [tp.ox + (tp.tx - tp.ox) * ease, tp.oy + (tp.ty - tp.oy) * ease, -1];
        const ln = Math.hypot(d[0], d[1], d[2]);
        const p2 = proj([d[0]/ln, d[1]/ln, d[2]/ln], b, W, H, cam.fov);
        if(!p2) continue;
        ctx.globalAlpha = (0.35 + 0.65 * ease) * (0.75 + 0.25 * Math.sin(t * 4 + tp.seed * 12));
        ctx.fillStyle = DATA.accentHex;
        ctx.beginPath(); ctx.arc(p2[0], p2[1], (1.6 + ease * 0.9) * dpr, 0, 6.283); ctx.fill();
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }

    // 6. Horizon 3D Festive Tree + Chalet
    const treeB = proj([-0.26, -0.09, -0.96], b, W, H, cam.fov);
    const treeT = proj([-0.26, 0.2, -0.94], b, W, H, cam.fov);
    if(treeB && treeT){
      const th = Math.max(70 * dpr, treeB[1] - treeT[1]), cx = treeB[0], by = treeB[1];
      const chX = cx - th * 0.72, chY = by, chW = th * 0.34, chH = th * 0.22;
      ctx.fillStyle = "#3b2316"; ctx.fillRect(chX - chW/2, chY - chH, chW, chH);
      ctx.fillStyle = "#d9e9fc"; ctx.beginPath(); ctx.moveTo(chX - chW*0.62, chY - chH); ctx.lineTo(chX, chY - chH*1.65); ctx.lineTo(chX + chW*0.62, chY - chH); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd685"; ctx.fillRect(chX - chW*0.3, chY - chH*0.65, chW*0.2, chH*0.3); ctx.fillRect(chX + chW*0.1, chY - chH*0.65, chW*0.2, chH*0.3);

      for(let k = 0; k < 7; k++){
        const y0 = by - th * (0.1 + k * 0.115), y1 = y0 - th * 0.26, hw = th * 0.35 * (1 - k * 0.12);
        ctx.fillStyle = "#0b3b29"; ctx.beginPath(); ctx.moveTo(cx, y1); ctx.lineTo(cx - hw, y0); ctx.lineTo(cx + hw, y0); ctx.closePath(); ctx.fill();
      }
      const lc = ["#fde68a", "#fb7185", "#4ade80", "#60a5fa", "#ffffff"];
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for(let i = 0; i < 85; i++){
        const f = i / 84, ly = by - th * (0.12 + f * 0.8), lx = cx + Math.sin(f * 36 + i) * th * 0.31 * (1 - f * 0.85);
        ctx.globalAlpha = 0.45 + 0.55 * Math.sin(t * 3 + i);
        ctx.fillStyle = lc[i % lc.length];
        ctx.beginPath(); ctx.arc(lx, ly, Math.max(1.5, th * 0.012), 0, 6.283); ctx.fill();
      }
      ctx.restore(); ctx.globalAlpha = 1;
    }

    // 7. Hero Santa Sleigh Sky-Descent -> Landing -> Center Gift Handoff (Tiered)
    if(openAt > 0){
      const isFree = DATA.plan === "free";
      const isVip = DATA.plan === "business";
      const arr = isFree ? 1 : Math.min(1, (t - openAt) / 3.8);
      if(arr >= 1 && !landed){
        landed = true;
        flightNote.classList.remove("show");
        giftCtaWrap.classList.add("show");
        if(!isFree) explode(W * 0.5, H * 0.66, DATA.accentHex, dpr);
      }

      if(!isFree){
        const fl = Math.min(1, arr / 0.82);
        const sx = W * (0.16 + fl * 0.42 + Math.sin(fl * 3.14) * 0.12);
        const sy = H * (0.2 + fl * 0.42);
        const sc = (0.45 + fl * 0.72) * dpr;

        // Sculpted Swan-Neck Sleigh & Tiered Reindeer Team (2 / 4 / 6)
        ctx.save(); ctx.translate(sx, sy);
        if((DATA.plan === "premium" || isVip) && fl < 1){
          ctx.fillStyle = isVip ? "rgba(254,240,138,.68)" : "rgba(253,230,138,.5)";
          for(let tr = 1; tr <= 16; tr++){
            ctx.beginPath(); ctx.arc(-tr * 9 * sc, -tr * 4 * sc + Math.sin(t*8+tr)*3, Math.max(1, (4.4 - tr*0.24)*dpr), 0, 6.283); ctx.fill();
          }
        }
        // Curved Swan-Neck Sleigh Body + Gold Runner
        ctx.fillStyle = "#991b1b";
        ctx.beginPath();
        ctx.moveTo(-36*sc, -20*sc);
        ctx.bezierCurveTo(-24*sc, -6*sc, 6*sc, -4*sc, 24*sc, -14*sc);
        ctx.bezierCurveTo(34*sc, -18*sc, 32*sc, 4*sc, 20*sc, 8*sc);
        ctx.lineTo(-32*sc, 8*sc);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#f5c451"; ctx.lineWidth = 3 * sc;
        ctx.beginPath(); ctx.moveTo(-38*sc, 11*sc); ctx.quadraticCurveTo(22*sc, 13*sc, 32*sc, 2*sc); ctx.stroke();

        // Articulated Reindeer Team
        const deerCount = DATA.plan === "basic" ? 2 : isVip ? 6 : 4;
        for(let d = 0; d < deerCount; d++){
          const dy = fl < 1 ? Math.sin(t * 14 + d) * 4.5 * sc : 0;
          const dx = (34 + d * 19) * sc;
          const legSw = fl < 1 ? Math.sin(t * 16 + d) * 5 * sc : 0;
          ctx.fillStyle = "#784225"; ctx.fillRect(dx, -4*sc + dy, 14*sc, 8*sc);
          // Legs + Antlers
          ctx.strokeStyle = "#5c311a"; ctx.lineWidth = 2 * sc;
          ctx.beginPath();
          ctx.moveTo(dx + 2*sc, 4*sc + dy); ctx.lineTo(dx + 2*sc - legSw, 12*sc + dy);
          ctx.moveTo(dx + 12*sc, 4*sc + dy); ctx.lineTo(dx + 12*sc + legSw, 12*sc + dy);
          ctx.stroke();
          ctx.strokeStyle = "#e5d3b3"; ctx.lineWidth = 1.5 * sc;
          ctx.beginPath(); ctx.moveTo(dx + 11*sc, -4*sc + dy); ctx.lineTo(dx + 9*sc, -13*sc + dy); ctx.stroke();
          if((DATA.plan === "premium" || isVip) && d === deerCount - 1){
            ctx.fillStyle = "#ff2e2e"; ctx.beginPath(); ctx.arc(dx + 16*sc, -1*sc + dy, 3.8*sc, 0, 6.283); ctx.fill();
          }
        }
        ctx.restore();
      }

      // Royal VIP Twin Stage Sparkler Fountains
      if(isVip){
        ctx.save(); ctx.globalCompositeOperation = "lighter";
        [W * 0.16, W * 0.84].forEach(function(fx){
          for(let s = 0; s < 14; s++){
            const ph = ((t * 1.4 + s / 14) % 1);
            const px = fx + Math.sin(s * 2.3 + t * 5) * 18 * ph * dpr;
            const py = H * 0.82 - ph * 110 * dpr + 55 * ph * ph * dpr;
            ctx.globalAlpha = 1 - ph;
            ctx.fillStyle = "#fde68a";
            ctx.beginPath(); ctx.arc(px, py, 2.2 * dpr, 0, 6.283); ctx.fill();
          }
        });
        ctx.restore(); ctx.globalAlpha = 1;
      }

      // Dismounted Santa & Clickable Glowing Gift Box in Center Foreground
      if(arr >= 0.82){
        const k = Math.min(1, (arr - 0.82) / 0.18);
        const gx = W * 0.5, gy = H * 0.68 + (isFree ? 0 : Math.sin(t * 2.5) * 6 * dpr);
        const gSize = 44 * dpr * k;

        // Royal VIP Crimson-Gold Starlight Carpet + Flickering Path Lanterns
        if(isVip){
          ctx.fillStyle = "rgba(136,19,55,.88)";
          ctx.beginPath();
          ctx.moveTo(W * 0.44, H * 0.65); ctx.lineTo(W * 0.56, H * 0.65);
          ctx.lineTo(W * 0.62, H * 0.94); ctx.lineTo(W * 0.38, H * 0.94);
          ctx.closePath(); ctx.fill();
          ctx.strokeStyle = "#fde047"; ctx.lineWidth = 3 * dpr; ctx.stroke();
          for(let l = 0; l < 4; l++){
            const ly = H * (0.69 + l * 0.068);
            const lxOff = W * (0.075 + l * 0.015);
            [W * 0.5 - lxOff, W * 0.5 + lxOff].forEach(function(lx, si){
              const pulse = 3.2 + Math.sin(t * 5 + l + si) * 1.1;
              ctx.fillStyle = "#fef08a";
              ctx.beginPath(); ctx.arc(lx, ly, pulse * dpr, 0, 6.283); ctx.fill();
            });
          }
        }

        // Gift-Open Rising Golden Light Pillar (Premium & Royal VIP)
        if(giftOpened && (DATA.plan === "premium" || isVip)){
          const pg = ctx.createLinearGradient(gx, gy, gx, gy - gSize * 4.8);
          pg.addColorStop(0, isVip ? "rgba(254,240,138,.6)" : "rgba(253,230,138,.4)");
          pg.addColorStop(1, "rgba(253,230,138,0)");
          ctx.save(); ctx.globalCompositeOperation = "lighter";
          ctx.fillStyle = pg;
          ctx.fillRect(gx - gSize * 0.55, gy - gSize * 4.8, gSize * 1.1, gSize * 4.8);
          ctx.restore();
        }

        if(!isFree){
          const hg = ctx.createRadialGradient(gx, gy, 4, gx, gy, gSize * (isVip ? 2.4 : 1.9));
          hg.addColorStop(0, isVip ? "rgba(254,240,138,.7)" : "rgba(253,230,138,.55)");
          hg.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(gx, gy, gSize * (isVip ? 2.4 : 1.9), 0, 6.283); ctx.fill();
        }

        // Red-Gold Gift Box + Ribbon + Wax-Sealed Card Topper
        ctx.fillStyle = "#b91c1c"; ctx.fillRect(gx - gSize*0.65, gy - gSize*0.5, gSize*1.3, gSize);
        ctx.fillStyle = DATA.accentHex;
        ctx.fillRect(gx - gSize*0.14, gy - gSize*0.5, gSize*0.28, gSize);
        ctx.fillRect(gx - gSize*0.65, gy - gSize*0.1, gSize*1.3, gSize*0.2);

        // Ivory Card peeking from top of gift
        ctx.fillStyle = "#fff9eb"; ctx.fillRect(gx - gSize*0.48, gy - gSize*0.92, gSize*0.96, gSize*0.56);
        ctx.fillStyle = "#dc2626"; ctx.beginPath(); ctx.arc(gx, gy - gSize*0.64, gSize*0.15, 0, 6.283); ctx.fill();
        if(isVip){
          ctx.strokeStyle = "#fef08a"; ctx.lineWidth = 2 * dpr;
          ctx.beginPath(); ctx.arc(gx, gy - gSize*0.2, gSize * 1.15, t, t + 4.4); ctx.stroke();
        }

        giftScreenHit = { x: gx, y: gy - gSize*0.2, r: gSize * 1.4 };
      }
    }

    // 8. Rockets & Firework Spark Physics
    for(let i = rockets.length - 1; i >= 0; i--){
      const rk = rockets[i];
      if(t < burstAt + rk.delay) continue;
      const p = Math.min(1, (t - (burstAt + rk.delay)) / 0.55);
      const rx = rk.x + (rk.tx - rk.x) * p, ry = rk.y + (rk.ty - rk.y) * p;
      ctx.fillStyle = "#fef3c7"; ctx.beginPath(); ctx.arc(rx, ry, 2.6 * rk.dpr, 0, 6.283); ctx.fill();
      if(p >= 1){ explode(rk.tx, rk.ty, rk.col, rk.dpr); rockets.splice(i, 1); }
    }
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for(let i = sparks.length - 1; i >= 0; i--){
      const spk = sparks[i];
      spk.x += spk.vx * 0.016; spk.y += spk.vy * 0.016; spk.vy += 150 * 0.016; spk.life -= 0.018;
      if(spk.life <= 0){ sparks.splice(i, 1); continue; }
      ctx.globalAlpha = spk.life; ctx.fillStyle = spk.col;
      ctx.beginPath(); ctx.arc(spk.x, spk.y, spk.sz, 0, 6.283); ctx.fill();
    }
    ctx.restore(); ctx.globalAlpha = 1;

    // 9. Snowfall
    ctx.fillStyle = "rgba(255,255,255,0.82)";
    for(let i = 0; i < snow.length; i++){
      const f = snow[i];
      f.y = (f.y + f.v * 0.016) % 1;
      const fx = ((f.x + Math.sin(t + f.ph) * 0.015) * W + W) % W;
      ctx.beginPath(); ctx.arc(fx, f.y * H, f.r * dpr, 0, 6.283); ctx.fill();
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  function startSkyArrival(){
    tiltCard.classList.add("opening");
    setTimeout(function(){
      env.classList.add("hide");
      flightNote.classList.add("show");
      openAt = performance.now() / 1000;
      if(DATA.plan === "premium" || DATA.plan === "business") playFestiveMusic();
    }, 600);
  }

  function unwrapGiftAndShowCard(){
    giftOpened = true;
    giftCtaWrap.classList.remove("show");
    dock.classList.add("show");
    launchFireworks();
    modal.classList.add("show");
  }

  document.getElementById("openBtnSeal").onclick = startSkyArrival;
  document.getElementById("openBtnMain").onclick = startSkyArrival;
  document.getElementById("giftCtaBtn").onclick = unwrapGiftAndShowCard;
  document.getElementById("dockCardBtn").onclick = function(){ modal.classList.add("show"); };
  const fwBtn = document.getElementById("fireworkBtn");
  if(fwBtn) fwBtn.onclick = launchFireworks;
  document.getElementById("closeModalBtn").onclick = function(){ modal.classList.remove("show"); };
  document.getElementById("muteBtn").onclick = function(){
    if(DATA.plan === "free") return;
    muted = !muted;
    document.getElementById("muteBtn").textContent = muted ? "🔇 Muted" : "🔊 Music On";
  };
})();
</script>
</body>
</html>`;

  return { html, filename: `${slug}-live-3d-card.html` };
}
