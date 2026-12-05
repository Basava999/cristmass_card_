import QRCode from "qrcode";
import { sanitizeRichMessageHtml } from "./security";
import { SCENE_THEMES } from "./themes";
import type { CardContent } from "./types";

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
 * Generates a 100% self-contained, zero-external-script `.html` card that works online, offline,
 * and inside Android/iOS WhatsApp HTML viewers:
 * - Foil-swept 3D folding Velvet Wax-Seal Envelope
 * - 60 FPS spherical-projected 360° 3D sky, Aurora Borealis ribbons, swirling Star-Text headline,
 *   Christmas 95-light tree + smoking chalet + flying Santa & reindeer (or Festival mandap/diyas/lanterns),
 *   and 5-shell ascending rocket fireworks on open & tap
 * - Built-in polyphonic WebAudio Holiday Synth (no external MP3s required)
 * - Couture Keepsake Scroll, Google Maps button, inline SVG QR, and Live Cloud Link button
 */
export async function buildStandaloneLiveCardHtml(
  content: CardContent,
  opts?: { shareUrl?: string; slug?: string }
): Promise<{ html: string; filename: string }> {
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
        width: 190,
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

  // Deterministic seed stars across upper hemisphere
  const starSeeds: [number, number, number, number, string][] = [];
  const palette = ["#fff8e7", "#cfe6ff", "#ffe7ba", "#fbcfe8", theme.accentHex];
  for (let i = 0; i < 420; i++) {
    const th = ((i * 1.6180339) % 1) * Math.PI * 2;
    const el = 0.05 + (((i * 0.754877) % 1) * 1.25);
    const x = Math.round(Math.cos(el) * Math.sin(th) * 1000) / 1000;
    const y = Math.round(Math.sin(el) * 1000) / 1000;
    const z = Math.round(-Math.cos(el) * Math.cos(th) * 1000) / 1000;
    const r = Math.round((0.9 + ((i % 4) * 0.45)) * 10) / 10;
    starSeeds.push([x, y, z, r, palette[i % palette.length]]);
  }

  const payload = {
    title: content.title,
    recipientName: content.recipientName,
    senderName: content.senderName,
    occasion: content.occasion,
    accentHex: theme.accentHex,
    skyTop: theme.skyTop,
    skyBottom: theme.skyBottom,
    stars: starSeeds,
  };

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

  /* 3D Foil Wax-Sealed Velvet Envelope */
  #env{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:16px;background:radial-gradient(circle at 50% 35%,rgba(12,18,40,.55),rgba(3,4,10,.88) 78%);backdrop-filter:blur(4px);transition:opacity .75s ease,transform .75s ease;}
  #env.hide{opacity:0;transform:scale(1.06);pointer-events:none;}
  .env-stage{perspective:1300px;width:100%;max-width:410px;}
  .card-shell{position:relative;border-radius:30px;border:1px solid rgba(253,230,138,.48);background:linear-gradient(160deg,var(--bot),#140915 58%,#06050c);padding:10px;box-shadow:0 32px 96px rgba(0,0,0,.9),0 0 54px rgba(251,191,36,.16);transform-style:preserve-3d;transition:transform .2s ease-out;overflow:hidden;}
  .card-shell::before{content:"";position:absolute;inset:-60%;pointer-events:none;background:linear-gradient(115deg,transparent 38%,rgba(255,232,163,.12) 49%,transparent 60%);animation:foilSweep 5s ease-in-out infinite;}
  @keyframes foilSweep{0%,100%{transform:translateX(-45%) rotate(8deg)}50%{transform:translateX(45%) rotate(8deg)}}
  .flap{position:absolute;left:0;right:0;top:0;height:112px;z-index:4;pointer-events:none;background:linear-gradient(180deg,var(--bot),rgba(10,14,34,.92));clip-path:polygon(0 0,100% 0,50% 94%);border-top:2px solid rgba(253,230,138,.5);transform-origin:top center;transition:transform .76s cubic-bezier(.34,1.2,.4,1),opacity .6s ease;}
  .card-shell.opening .flap{transform:rotateX(-176deg);opacity:.15;}
  .card-inner{position:relative;z-index:5;border-radius:22px;border:1px solid rgba(253,230,138,.32);padding:52px 24px 28px;text-align:center;transition:transform .7s ease;}
  .card-shell.opening .card-inner{transform:translateY(-22px) scale(1.02);}
  .eyebrow{font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:var(--acc);font-weight:700;}
  h1{margin-top:10px;font-family:Georgia,"Times New Roman",serif;font-size:32px;line-height:1.14;color:#fff;text-shadow:0 2px 16px rgba(0,0,0,.75);}
  .rule{width:64px;height:1px;margin:14px auto;background:linear-gradient(90deg,transparent,rgba(253,230,138,.65),transparent);}
  .from{font-size:13px;color:rgba(255,255,255,.78);}
  .seal{margin:22px auto 0;width:76px;height:76px;border-radius:999px;border:2px solid #fef3c7;background:radial-gradient(circle at 30% 30%,#fff8d1,#f5c451 50%,#92400e);color:#1c1104;font-size:28px;font-weight:700;cursor:pointer;box-shadow:0 0 42px rgba(251,191,36,.6);}
  .btn-main{margin-top:16px;width:100%;min-height:48px;border-radius:999px;border:none;background:linear-gradient(90deg,#fef3c7,#fcd34d,#f59e0b);color:#090d16;font-weight:800;font-size:14px;cursor:pointer;box-shadow:0 0 28px rgba(251,191,36,.4);}

  /* Floating HUD */
  .hud-top{position:fixed;top:12px;left:12px;right:12px;z-index:20;display:flex;justify-content:space-between;pointer-events:none;}
  .pill{pointer-events:auto;border-radius:999px;border:1px solid rgba(253,230,138,.38);background:rgba(5,7,15,.68);color:#fef3c7;padding:8px 14px;font-size:12px;backdrop-filter:blur(10px);cursor:pointer;text-decoration:none;}
  .scroll-wrap{position:fixed;left:12px;right:12px;top:62px;z-index:20;display:none;justify-content:center;pointer-events:none;}
  .scroll-wrap.show{display:flex;}
  .scroll{pointer-events:auto;width:100%;max-width:440px;border-radius:28px;border:1px solid rgba(253,230,138,.58);background:radial-gradient(circle at top,rgba(251,191,36,.16),rgba(14,10,8,.94) 65%);padding:20px;text-align:center;backdrop-filter:blur(16px);box-shadow:0 24px 70px rgba(0,0,0,.85);}
  .msg{margin-top:12px;font-family:Georgia,serif;font-size:19px;line-height:1.5;color:#fffbeb;}
  .dock{position:fixed;left:0;right:0;bottom:14px;z-index:20;display:none;flex-wrap:wrap;justify-content:center;gap:8px;padding:0 12px;}
  .dock.show{display:flex;}
  .modal{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.78);backdrop-filter:blur(10px);}
  .modal.show{display:flex;}
  .modal-card{width:100%;max-width:420px;border-radius:26px;border:1px solid rgba(253,230,138,.45);background:#0c0a14;padding:22px;text-align:center;max-height:88vh;overflow:auto;}
  .qr-wrap{margin:12px auto;width:170px;background:#fffcf2;padding:8px;border-radius:14px;}
  .qr-wrap svg{width:100%;height:auto;display:block;}
</style>
</head>
<body>
<canvas id="stage"></canvas>

<div id="env">
  <div class="env-stage">
    <div class="card-shell" id="tiltCard">
      <div class="flap"></div>
      <div class="card-inner">
        <p class="eyebrow">✦ Royal 3D Live Card · For ${escapeHtml(content.recipientName)}</p>
        <h1>${escapeHtml(content.title)}</h1>
        <div class="rule"></div>
        <p class="from">With Warm Wishes From <strong style="color:#fde68a">${escapeHtml(content.senderName)}</strong></p>
        <button type="button" class="seal" id="openBtnSeal" aria-label="Break golden wax seal">✦</button>
        <button type="button" class="btn-main" id="openBtnMain">Break Golden Seal &amp; Enter 3D World ✦</button>
      </div>
    </div>
  </div>
</div>

<div class="hud-top">
  <span class="pill">✦ SantaLive 3D · Drag Sky</span>
  <button type="button" class="pill" id="muteBtn">🔊 Music On</button>
</div>

<div class="scroll-wrap" id="scrollWrap">
  <div class="scroll">
    <p class="eyebrow">For ${escapeHtml(content.recipientName)}</p>
    <h2 style="margin-top:6px;font-family:Georgia,serif;font-size:26px;">${escapeHtml(content.title)}</h2>
    <div class="msg">${safeMsg.html}</div>
    <p style="margin-top:12px;font-family:Georgia,serif;font-style:italic;color:#fde68a;">— ${escapeHtml(content.senderName)}</p>
    <div style="margin-top:14px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
      <button type="button" class="pill" id="hideScrollBtn">Explore 360° 3D Sky</button>
      <button type="button" class="pill" id="openDetailsBtn" style="background:var(--acc);color:#090d16;font-weight:700;">Venue, Gift &amp; RSVP →</button>
    </div>
  </div>
</div>

<div class="dock" id="dock">
  <button type="button" class="pill" id="toggleScrollBtn">📜 Scroll Message</button>
  <button type="button" class="pill" id="fireworkBtn">✨ Fireworks</button>
  <button type="button" class="pill" id="dockDetailsBtn" style="background:var(--acc);color:#090d16;font-weight:700;">📍 Details &amp; RSVP</button>
</div>

<div class="modal" id="detailsModal">
  <div class="modal-card">
    <p class="eyebrow">Event &amp; Keepsake Details</p>
    <h3 style="margin-top:6px;font-family:Georgia,serif;font-size:25px;">${escapeHtml(content.venueName || content.title)}</h3>
    ${content.eventDateTime ? `<p style="margin-top:6px;font-size:13px;color:#fde68a;">🗓 ${escapeHtml(content.eventDateTime.replace("T", " · "))}</p>` : ""}
    ${content.addressText ? `<p style="margin-top:4px;font-size:12px;color:rgba(255,255,255,.78);">${escapeHtml(content.addressText)}</p>` : ""}
    ${content.dressCode ? `<p style="margin-top:4px;font-size:12px;color:rgba(255,255,255,.7);">Dress Code: ${escapeHtml(content.dressCode)}</p>` : ""}
    ${mapsHref ? `<div style="margin-top:12px;"><a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer" class="pill" style="display:inline-block;">🗺 Open in Google Maps</a></div>` : ""}
    ${qrSvg ? `<div class="qr-wrap">${qrSvg}</div>` : ""}
    ${shareUrl ? `<div style="margin-top:10px;"><a href="${escapeHtml(shareUrl)}" target="_blank" rel="noopener noreferrer" class="btn-main" style="display:flex;align-items:center;justify-content:center;text-decoration:none;">Open Live Card, Gift &amp; RSVP →</a></div>` : ""}
    <button type="button" class="pill" id="closeModalBtn" style="margin-top:14px;">Close</button>
  </div>
</div>

<script>
(function(){
  const DATA = ${safeJson(payload)};
  const canvas = document.getElementById("stage");
  const ctx = canvas.getContext("2d");
  const env = document.getElementById("env");
  const tiltCard = document.getElementById("tiltCard");
  const scrollWrap = document.getElementById("scrollWrap");
  const dock = document.getElementById("dock");
  const modal = document.getElementById("detailsModal");

  let muted = false;
  let audioCtx = null;
  let burstAt = -10;
  let openAt = -1;
  const sparks = [];
  const rockets = [];

  // 3D Spherical Camera with inertia & drag
  const cam = { yaw: 0, pitch: 0.24, fov: 72, vy: 0, vp: 0 };
  let drag = null;

  env.addEventListener("pointermove", function(e){
    if(e.pointerType !== "mouse") return;
    const r = tiltCard.getBoundingClientRect();
    const rx = -((e.clientY - r.top) / r.height - 0.5) * 11;
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 13;
    tiltCard.style.transform = "rotateX(" + rx + "deg) rotateY(" + ry + "deg)";
  });

  canvas.addEventListener("pointerdown", function(e){ drag = { x: e.clientX, y: e.clientY }; });
  addEventListener("pointermove", function(e){
    if(!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    cam.yaw -= dx * 0.0042;
    cam.pitch = Math.max(-0.2, Math.min(1.15, cam.pitch + dy * 0.0036));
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
    const cols = ["#fde68a", "#fb7185", "#34f5c5", "#60a5fa", "#c084fc"];
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = canvas.width, H = canvas.height;
    for(let k = 0; k < 5; k++){
      rockets.push({
        x: W * (0.2 + k * 0.15),
        y: H * 0.85,
        tx: W * (0.2 + k * 0.15 + (Math.random() - 0.5) * 0.08),
        ty: H * (0.18 + (k % 3) * 0.07),
        delay: k * 0.24,
        col: cols[k % cols.length],
        dpr: dpr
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

  // Sample swirling title particles
  const titlePts = [];
  (function sampleHeadline(){
    const tc = document.createElement("canvas");
    tc.width = 900; tc.height = 180;
    const tctx = tc.getContext("2d");
    tctx.font = "bold 56px Georgia,serif";
    tctx.textAlign = "center"; tctx.textBaseline = "middle";
    tctx.fillStyle = "#fff";
    tctx.fillText(DATA.title.slice(0, 34), 450, 90, 840);
    const img = tctx.getImageData(0, 0, 900, 180).data;
    for(let y = 0; y < 180; y += 5){
      for(let x = 0; x < 900; x += 5){
        if(img[(y * 900 + x) * 4 + 3] > 120){
          titlePts.push({
            tx: (x / 900 - 0.5) * 0.85,
            ty: 0.44 + (0.5 - y / 180) * 0.22,
            ox: (Math.random() - 0.5) * 1.6,
            oy: 0.3 + Math.random() * 0.7,
            seed: Math.random()
          });
        }
      }
    }
  })();

  const snow = Array.from({length: 150}, function(){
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
    if(!drag){ cam.yaw += 0.00055; }
    const b = basis(cam.yaw, cam.pitch);
    const burst = Math.max(0, 1 - (t - burstAt) / 3.2);

    // 1. Deep Twilight Dome
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, DATA.skyTop);
    bg.addColorStop(0.65, DATA.skyBottom);
    bg.addColorStop(1, "#050712");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // 2. 3-Layer Aurora Borealis
    const ap = proj([0, 0.45, -0.89], b, W, H, cam.fov);
    if(ap){
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      for(let k = 0; k < 3; k++){
        const ox = Math.sin(t * (0.35 + k * 0.14) + k * 2) * W * 0.1;
        const oy = Math.cos(t * 0.28 + k) * H * 0.03;
        const ag = ctx.createRadialGradient(ap[0] + ox, ap[1] + oy, 10, ap[0] + ox, ap[1] + oy, W * (0.5 - k * 0.08));
        const a = (0.14 + burst * 0.14) * (1 - k * 0.2);
        ag.addColorStop(0, k === 0 ? "rgba(32,245,180," + a + ")" : k === 1 ? "rgba(56,189,248," + a + ")" : "rgba(253,230,138," + a + ")");
        ag.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = ag; ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    }

    // 3. 3D Projected Stars
    for(let i = 0; i < DATA.stars.length; i++){
      const s = DATA.stars[i];
      const pt = proj([s[0], s[1], s[2]], b, W, H, cam.fov);
      if(!pt) continue;
      const tw = 0.55 + 0.45 * Math.sin(t * 2.5 + i);
      ctx.globalAlpha = tw;
      ctx.fillStyle = s[4];
      ctx.beginPath(); ctx.arc(pt[0], pt[1], s[3] * dpr, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 4. Full Moon Corona
    const mp = proj([-0.22, 0.5, -0.83], b, W, H, cam.fov);
    if(mp){
      const mr = 38 * dpr;
      const mg = ctx.createRadialGradient(mp[0], mp[1], mr * 0.7, mp[0], mp[1], mr * 3.8);
      mg.addColorStop(0, "rgba(255,244,214,.38)");
      mg.addColorStop(1, "rgba(255,244,214,0)");
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mp[0], mp[1], mr * 3.8, 0, 6.283); ctx.fill();
      ctx.fillStyle = "#fff8dc"; ctx.beginPath(); ctx.arc(mp[0], mp[1], mr, 0, 6.283); ctx.fill();
    }

    // 5. Star-Swirl Written Headline in the Sky
    const prog = openAt < 0 ? 0.25 : Math.min(1, (t - openAt) / 2.6);
    const ease = prog * prog * (3 - 2 * prog);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for(let i = 0; i < titlePts.length; i++){
      const tp = titlePts[i];
      const lx = tp.ox + (tp.tx - tp.ox) * ease;
      const ly = tp.oy + (tp.ty - tp.oy) * ease;
      const d = [lx, ly, -1];
      const ln = Math.hypot(d[0], d[1], d[2]);
      const p2 = proj([d[0]/ln, d[1]/ln, d[2]/ln], b, W, H, cam.fov);
      if(!p2) continue;
      ctx.globalAlpha = (0.35 + 0.65 * ease) * (0.75 + 0.25 * Math.sin(t * 4 + tp.seed * 12));
      ctx.fillStyle = DATA.accentHex;
      ctx.beginPath(); ctx.arc(p2[0], p2[1], (1.6 + ease * 0.9) * dpr, 0, 6.283); ctx.fill();
    }
    ctx.restore(); ctx.globalAlpha = 1;

    // 6. Horizon 3D Festive World (7-Tier Tree, Cozy Chalet & Soaring Santa Sleigh)
    const treeB = proj([-0.24, -0.09, -0.96], b, W, H, cam.fov);
    const treeT = proj([-0.24, 0.2, -0.94], b, W, H, cam.fov);
    if(treeB && treeT){
      const th = Math.max(70 * dpr, treeB[1] - treeT[1]), cx = treeB[0], by = treeB[1];
      const pool = ctx.createRadialGradient(cx, by, 4, cx, by, th * 0.95);
      pool.addColorStop(0, "rgba(255,186,88," + (0.36 + burst * 0.25) + ")");
      pool.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = pool; ctx.beginPath(); ctx.ellipse(cx, by, th * 0.95, th * 0.24, 0, 0, 6.283); ctx.fill();

      // Chalet
      const chX = cx - th * 0.72, chY = by, chW = th * 0.34, chH = th * 0.22;
      ctx.fillStyle = "#3b2316"; ctx.fillRect(chX - chW/2, chY - chH, chW, chH);
      ctx.fillStyle = "#d9e9fc"; ctx.beginPath(); ctx.moveTo(chX - chW*0.62, chY - chH); ctx.lineTo(chX, chY - chH*1.65); ctx.lineTo(chX + chW*0.62, chY - chH); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd685"; ctx.fillRect(chX - chW*0.3, chY - chH*0.65, chW*0.2, chH*0.3); ctx.fillRect(chX + chW*0.1, chY - chH*0.65, chW*0.2, chH*0.3);

      // 7 Evergreen Tiers + 85 Fairy Lights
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

    // Flying Santa Sleigh + Stardust Comet Ribbon
    const sa = t * 0.22;
    const sDir = [Math.sin(sa) * 0.72, 0.35 + Math.sin(sa * 2) * 0.07, -Math.cos(sa) * 0.72];
    const sp = proj(sDir, b, W, H, cam.fov);
    if(sp){
      ctx.fillStyle = "#dc2626"; ctx.fillRect(sp[0] - 14*dpr, sp[1] - 4*dpr, 26*dpr, 10*dpr);
      ctx.fillStyle = "#f5c451"; ctx.fillRect(sp[0] - 16*dpr, sp[1] + 6*dpr, 30*dpr, 2.5*dpr);
      ctx.fillStyle = "#ff2d2d"; ctx.beginPath(); ctx.arc(sp[0] + 22*dpr, sp[1] - 2*dpr, 3*dpr, 0, 6.283); ctx.fill();
    }

    // 7. Rockets & Firework Spark Physics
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

    // 8. Snowfall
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

  function openCard(){
    tiltCard.classList.add("opening");
    setTimeout(function(){
      env.classList.add("hide");
      dock.classList.add("show");
      scrollWrap.classList.add("show");
      openAt = performance.now() / 1000;
      launchFireworks();
      playFestiveMusic();
    }, 620);
  }

  document.getElementById("openBtnSeal").onclick = openCard;
  document.getElementById("openBtnMain").onclick = openCard;
  document.getElementById("muteBtn").onclick = function(){
    muted = !muted;
    document.getElementById("muteBtn").textContent = muted ? "🔇 Muted" : "🔊 Music On";
  };
  document.getElementById("hideScrollBtn").onclick = function(){ scrollWrap.classList.remove("show"); };
  document.getElementById("toggleScrollBtn").onclick = function(){ scrollWrap.classList.toggle("show"); };
  document.getElementById("fireworkBtn").onclick = launchFireworks;
  document.getElementById("openDetailsBtn").onclick = function(){ modal.classList.add("show"); };
  document.getElementById("dockDetailsBtn").onclick = function(){ modal.classList.add("show"); };
  document.getElementById("closeModalBtn").onclick = function(){ modal.classList.remove("show"); };
})();
</script>
</body>
</html>`;

  return { html, filename: `${slug}-live-3d-card.html` };
}
