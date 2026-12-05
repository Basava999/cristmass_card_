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
 * Generates a single self-contained, download-and-share `.html` file containing:
 * - Royal 3D tilting Velvet & Gold Wax-Seal Envelope
 * - Real-time WebGL Three.js Aurora + Star-Constellation Title + 3D Santa/Tree/Fireworks (with automatic offline 2D Canvas VFX fallback)
 * - Built-in WebAudio polyphonic holiday music synth
 * - Embossed keepsake scroll, venue Google Maps button, inline SVG QR, and Surprise Gift reveal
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

  const payload = {
    title: content.title,
    recipientName: content.recipientName,
    senderName: content.senderName,
    occasion: content.occasion,
    accentHex: theme.accentHex,
    skyTop: theme.skyTop,
    skyBottom: theme.skyBottom,
  };

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<meta name="theme-color" content="${escapeHtml(theme.skyTop)}" />
<title>${escapeHtml(content.title)} — SantaLive 3D Card</title>${ogMeta}
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,500&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" />
<style>
  :root{--top:${theme.skyTop};--bot:${theme.skyBottom};--acc:${theme.accentHex};}
  *{box-sizing:border-box;margin:0;padding:0;}
  html,body{height:100%;background:#04060f;color:#fff;font-family:'Plus Jakarta Sans',system-ui,sans-serif;overflow:hidden;}
  #stage{position:fixed;inset:0;width:100%;height:100%;background:linear-gradient(180deg,var(--top),var(--bot),#050409);}
  #env{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;padding:16px;background:radial-gradient(circle at 50% 35%,var(--bot),#04040a 75%);transition:opacity .7s ease,transform .7s ease;}
  #env.hide{opacity:0;transform:scale(1.06);pointer-events:none;}
  .card-shell{width:100%;max-width:430px;border-radius:30px;border:1px solid rgba(253,230,138,.45);background:linear-gradient(155deg,var(--bot),#140915 60%,#07060d);padding:10px;box-shadow:0 30px 90px rgba(0,0,0,.88);transition:transform .15s ease;}
  .card-inner{border-radius:22px;border:1px solid rgba(253,230,138,.32);padding:32px 24px;text-align:center;}
  .eyebrow{font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:var(--acc);font-weight:700;}
  h1{margin-top:10px;font-family:'Cormorant Garamond',Georgia,serif;font-size:34px;line-height:1.12;color:#fff;}
  .from{margin-top:8px;font-size:13px;color:rgba(255,255,255,.72);}
  .seal{margin:26px auto 0;width:78px;height:78px;border-radius:999px;border:2px solid #fef3c7;background:radial-gradient(circle at 30% 30%,#fff8d1,#f5c451 50%,#92400e);color:#1c1104;font-size:28px;font-weight:700;cursor:pointer;box-shadow:0 0 42px rgba(251,191,36,.58);}
  .btn-main{margin-top:18px;width:100%;min-height:48px;border-radius:999px;border:none;background:linear-gradient(90deg,#fef3c7,#fcd34d,#f59e0b);color:#090d16;font-weight:800;font-size:14px;cursor:pointer;}
  .hud-top{position:fixed;top:12px;left:12px;right:12px;z-index:20;display:flex;justify-content:space-between;pointer-events:none;}
  .pill{pointer-events:auto;border-radius:999px;border:1px solid rgba(253,230,138,.38);background:rgba(5,7,15,.65);color:#fef3c7;padding:8px 14px;font-size:12px;backdrop-filter:blur(10px);cursor:pointer;text-decoration:none;}
  .scroll-wrap{position:fixed;left:12px;right:12px;top:64px;z-index:20;display:none;justify-content:center;pointer-events:none;}
  .scroll-wrap.show{display:flex;}
  .scroll{pointer-events:auto;width:100%;max-width:440px;border-radius:26px;border:1px solid rgba(253,230,138,.55);background:radial-gradient(circle at top,rgba(251,191,36,.16),rgba(14,10,8,.94) 65%);padding:20px;text-align:center;backdrop-filter:blur(16px);box-shadow:0 24px 70px rgba(0,0,0,.85);}
  .msg{margin-top:12px;font-family:'Cormorant Garamond',Georgia,serif;font-size:20px;line-height:1.5;color:#fffbeb;}
  .dock{position:fixed;left:0;right:0;bottom:14px;z-index:20;display:none;flex-wrap:wrap;justify-content:center;gap:8px;padding:0 12px;}
  .dock.show{display:flex;}
  .modal{position:fixed;inset:0;z-index:40;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.78);backdrop-filter:blur(10px);}
  .modal.show{display:flex;}
  .modal-card{width:100%;max-width:420px;border-radius:24px;border:1px solid rgba(253,230,138,.4);background:#0c0a14;padding:22px;text-align:center;max-height:88vh;overflow:auto;}
  .qr-wrap{margin:12px auto;width:170px;background:#fffcf2;padding:8px;border-radius:14px;}
  .qr-wrap svg{width:100%;height:auto;display:block;}
</style>
</head>
<body>
<canvas id="stage"></canvas>

<div id="env">
  <div class="card-shell" id="tiltCard">
    <div class="card-inner">
      <p class="eyebrow">✦ Royal 3D Live Card · For ${escapeHtml(content.recipientName)}</p>
      <h1>${escapeHtml(content.title)}</h1>
      <p class="from">From <strong style="color:#fde68a">${escapeHtml(content.senderName)}</strong></p>
      <button type="button" class="seal" id="openBtnSeal" aria-label="Open card">✦</button>
      <button type="button" class="btn-main" id="openBtnMain">Break Golden Seal &amp; Enter 3D Card ✦</button>
    </div>
  </div>
</div>

<div class="hud-top">
  <span class="pill">✦ SantaLive 3D</span>
  <button type="button" class="pill" id="muteBtn">🔊 Music On</button>
</div>

<div class="scroll-wrap" id="scrollWrap">
  <div class="scroll">
    <p class="eyebrow">For ${escapeHtml(content.recipientName)}</p>
    <h2 style="margin-top:6px;font-family:'Cormorant Garamond',serif;font-size:28px;">${escapeHtml(content.title)}</h2>
    <div class="msg">${safeMsg.html}</div>
    <p style="margin-top:12px;font-family:'Cormorant Garamond',serif;font-style:italic;color:#fde68a;">— ${escapeHtml(content.senderName)}</p>
    <div style="margin-top:14px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
      <button type="button" class="pill" id="hideScrollBtn">Watch 3D Sky</button>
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
    <h3 style="margin-top:6px;font-family:'Cormorant Garamond',serif;font-size:26px;">${escapeHtml(content.venueName || content.title)}</h3>
    ${content.eventDateTime ? `<p style="margin-top:6px;font-size:13px;color:#fde68a;">🗓 ${escapeHtml(content.eventDateTime.replace("T", " · "))}</p>` : ""}
    ${content.addressText ? `<p style="margin-top:4px;font-size:12px;color:rgba(255,255,255,.75);">${escapeHtml(content.addressText)}</p>` : ""}
    ${content.dressCode ? `<p style="margin-top:4px;font-size:12px;color:rgba(255,255,255,.7);">Dress Code: ${escapeHtml(content.dressCode)}</p>` : ""}
    ${mapsHref ? `<div style="margin-top:12px;"><a href="${escapeHtml(mapsHref)}" target="_blank" rel="noopener noreferrer" class="pill" style="display:inline-block;">🗺 Open in Google Maps</a></div>` : ""}
    ${qrSvg ? `<div class="qr-wrap">${qrSvg}</div>` : ""}
    ${shareUrl ? `<div style="margin-top:10px;"><a href="${escapeHtml(shareUrl)}" target="_blank" rel="noopener noreferrer" class="btn-main" style="display:flex;align-items:center;justify-content:center;text-decoration:none;">Open Interactive RSVP &amp; Photos →</a></div>` : ""}
    <button type="button" class="pill" id="closeModalBtn" style="margin-top:14px;">Close</button>
  </div>
</div>

<script type="importmap">{"imports":{"three":"https://esm.sh/three@0.187.0"}}</script>
<script type="module">
const DATA = ${safeJson(payload)};
const canvas = document.getElementById("stage");
const env = document.getElementById("env");
const tiltCard = document.getElementById("tiltCard");
const scrollWrap = document.getElementById("scrollWrap");
const dock = document.getElementById("dock");
const modal = document.getElementById("detailsModal");
let muted = false;
let burstTime = -10;
let audioCtx = null;

env.addEventListener("pointermove",(e)=>{
  if(e.pointerType!=="mouse") return;
  const r = tiltCard.getBoundingClientRect();
  const rx = -((e.clientY-r.top)/r.height - 0.5)*11;
  const ry = ((e.clientX-r.left)/r.width - 0.5)*13;
  tiltCard.style.transform = "rotateX("+rx+"deg) rotateY("+ry+"deg)";
});

function playFestiveSong(){
  if(muted) return;
  try{
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    if(audioCtx.state==="suspended") audioCtx.resume();
    const notes = [659.25,659.25,659.25,0,659.25,659.25,659.25,0,659.25,783.99,523.25,587.33,659.25,0,698.46,698.46,698.46,698.46,698.46,659.25,659.25,659.25,587.33,587.33,659.25,587.33,783.99];
    let idx = 0;
    setInterval(()=>{
      if(muted || !audioCtx) return;
      const f = notes[idx % notes.length]; idx++;
      if(!f) return;
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.06, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.34);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + 0.36);
    }, 340);
  }catch{}
}

function start2DFallback(){
  const ctx = canvas.getContext("2d");
  const resize=()=>{canvas.width=innerWidth;canvas.height=innerHeight;};
  resize(); addEventListener("resize",resize);
  const stars = Array.from({length:180},(_,i)=>({x:Math.random()*canvas.width,y:Math.random()*canvas.height,r:1+Math.random()*2,s:0.4+Math.random()*1.2,p:i}));
  let t=0;
  function loop(){
    t+=0.016;
    const g=ctx.createLinearGradient(0,0,0,canvas.height);
    g.addColorStop(0,DATA.skyTop); g.addColorStop(1,DATA.skyBottom);
    ctx.fillStyle=g; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle="#fde68a";
    ctx.font="bold 38px Georgia,serif"; ctx.textAlign="center";
    ctx.fillText(DATA.title, canvas.width/2, canvas.height*0.26);
    for(const st of stars){
      st.y += st.s; if(st.y>canvas.height) st.y=0;
      ctx.fillStyle = st.p%4===0 ? DATA.accentHex : "#fff";
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, Math.PI*2); ctx.fill();
    }
    requestAnimationFrame(loop);
  }
  loop();
}

async function init3D(){
  try{
    const THREE = await import("three");
    const renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
    renderer.setSize(innerWidth,innerHeight);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(DATA.skyTop);
    scene.fog = new THREE.Fog(DATA.skyBottom, 14, 46);
    const camera = new THREE.PerspectiveCamera(48, innerWidth/innerHeight, 0.1, 100);
    camera.position.set(0, 3.2, 10.2);

    scene.add(new THREE.AmbientLight(0xbbe0ff, 0.7));
    const sun = new THREE.DirectionalLight(0xfff1c9, 1.4); sun.position.set(-4,12,6); scene.add(sun);

    // GLSL Aurora Curtain
    const aGeo = new THREE.CylinderGeometry(28,32,16,64,6,true,-Math.PI*0.6,Math.PI*1.2);
    const aMat = new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
      uniforms:{uT:{value:0},uB:{value:0},uAcc:{value:new THREE.Color(DATA.accentHex)}},
      vertexShader:"uniform float uT;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.xz+=normalize(p.xz)*sin(uv.x*14.0+uT*.5)*1.2;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}",
      fragmentShader:"uniform float uT,uB;uniform vec3 uAcc;varying vec2 vUv;void main(){float ex=smoothstep(0.,.18,vUv.x)*smoothstep(1.,.82,vUv.x);float vy=smoothstep(0.,.25,vUv.y)*smoothstep(1.,.28,vUv.y);float c=pow(.5+.5*sin(vUv.x*32.+uT*.35),1.8);vec3 col=mix(vec3(.14,.95,.72),uAcc,.45+.2*uB);float a=ex*vy*c*.26*(1.+uB);gl_FragColor=vec4(col*a,a);}"
    });
    const aurora = new THREE.Mesh(aGeo,aMat); aurora.position.y=11; scene.add(aurora);

    // Moon & Ground
    const moon = new THREE.Mesh(new THREE.CircleGeometry(3.2,32),new THREE.MeshBasicMaterial({color:0xfff4d6}));
    moon.position.set(0,10.5,-26); scene.add(moon);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(28,48),new THREE.MeshStandardMaterial({color:0xdce9f8,roughness:.85}));
    ground.rotation.x=-Math.PI/2; scene.add(ground);

    // Stylized Tree & Santa
    const treeGroup = new THREE.Group(); treeGroup.position.set(-2.2,0,-1);
    for(let i=0;i<5;i++){const cone=new THREE.Mesh(new THREE.ConeGeometry(1.4-i*.22,1.1,16),new THREE.MeshStandardMaterial({color:0x0b3b29}));cone.position.y=1.1+i*.6;treeGroup.add(cone);}
    const topper = new THREE.Mesh(new THREE.OctahedronGeometry(.25),new THREE.MeshBasicMaterial({color:0xfde68a})); topper.position.y=4.3; treeGroup.add(topper);
    scene.add(treeGroup);

    const santa = new THREE.Group(); santa.position.set(0.8,0,1.2);
    const coat = new THREE.Mesh(new THREE.ConeGeometry(.55,1.3,12),new THREE.MeshStandardMaterial({color:0xdc2626})); coat.position.y=0.95; santa.add(coat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(.32,12,12),new THREE.MeshStandardMaterial({color:0xfde6c8})); head.position.y=1.82; santa.add(head);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(.32,.55,12),new THREE.MeshStandardMaterial({color:0xdc2626})); hat.position.y=2.22; santa.add(hat);
    scene.add(santa);

    // Snowfall
    const sCount = 320, sPos = new Float32Array(sCount*3);
    for(let i=0;i<sCount;i++){sPos[i*3]=(Math.random()-.5)*24;sPos[i*3+1]=Math.random()*13;sPos[i*3+2]=(Math.random()-.5)*20;}
    const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute("position",new THREE.BufferAttribute(sPos,3));
    const snow = new THREE.Points(sGeo,new THREE.PointsMaterial({color:0xffffff,size:.11,transparent:true,opacity:.85}));
    scene.add(snow);

    // Star-Writing Title Particles
    const tc=document.createElement("canvas");tc.width=1024;tc.height=256;const tctx=tc.getContext("2d");
    tctx.font="bold 64px Georgia,serif";tctx.textAlign="center";tctx.textBaseline="middle";tctx.fillStyle="#fff";tctx.fillText(DATA.title.slice(0,36),512,128,940);
    const img=tctx.getImageData(0,0,1024,256).data; const pts=[];
    for(let y=0;y<256;y+=5)for(let x=0;x<1024;x+=5)if(img[(y*1024+x)*4+3]>120)pts.push([(x/1024-.5)*15,(0.5-y/256)*3.6]);
    const pGeo=new THREE.BufferGeometry(), pArr=new Float32Array(pts.length*3);
    for(let i=0;i<pts.length;i++){pArr[i*3]=pts[i][0];pArr[i*3+1]=5.8+pts[i][1];pArr[i*3+2]=-9;}
    pGeo.setAttribute("position",new THREE.BufferAttribute(pArr,3));
    scene.add(new THREE.Points(pGeo,new THREE.PointsMaterial({color:DATA.accentHex,size:.12,transparent:true,blending:THREE.AdditiveBlending})));

    addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
    let mx=0,my=0;
    addEventListener("pointermove",(e)=>{mx=(e.clientX/innerWidth-.5)*2; my=(e.clientY/innerHeight-.5);});

    const clock = new THREE.Clock();
    function animate(){
      const t = clock.getElapsedTime();
      aMat.uniforms.uT.value = t;
      aMat.uniforms.uB.value = Math.max(0, 1 - (t - burstTime)*0.5);
      camera.position.x += (mx*1.6 - camera.position.x)*0.05;
      camera.position.y += (3.1 - my*0.8 - camera.position.y)*0.05;
      camera.lookAt(0,2.4,-2);
      santa.rotation.y = Math.sin(t*1.2)*0.22;
      const arr = sGeo.attributes.position.array;
      for(let i=0;i<sCount;i++){arr[i*3+1]-=0.03; if(arr[i*3+1]<0) arr[i*3+1]=13;}
      sGeo.attributes.position.needsUpdate=true;
      renderer.render(scene,camera);
      requestAnimationFrame(animate);
    }
    animate();
  }catch{
    start2DFallback();
  }
}

init3D();

function openCard(){
  env.classList.add("hide");
  dock.classList.add("show");
  scrollWrap.classList.add("show");
  burstTime = performance.now()/1000;
  playFestiveSong();
}
document.getElementById("openBtnSeal").onclick = openCard;
document.getElementById("openBtnMain").onclick = openCard;
document.getElementById("muteBtn").onclick = ()=>{
  muted = !muted;
  document.getElementById("muteBtn").textContent = muted ? "🔇 Muted" : "🔊 Music On";
};
document.getElementById("hideScrollBtn").onclick = ()=>scrollWrap.classList.remove("show");
document.getElementById("toggleScrollBtn").onclick = ()=>scrollWrap.classList.toggle("show");
document.getElementById("fireworkBtn").onclick = ()=>{burstTime = performance.now()/1000;};
document.getElementById("openDetailsBtn").onclick = ()=>modal.classList.add("show");
document.getElementById("dockDetailsBtn").onclick = ()=>modal.classList.add("show");
document.getElementById("closeModalBtn").onclick = ()=>modal.classList.remove("show");
</script>
</body>
</html>`;

  return { html, filename: `${slug}-live-3d-card.html` };
}
