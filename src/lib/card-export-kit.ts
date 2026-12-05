import QRCode from "qrcode";
import { SCENE_THEMES } from "./themes";
import type { ThemeId } from "./types";

export interface InvitationExportMeta {
  title: string;
  senderName: string;
  recipientName: string;
  messagePlain: string;
  eventDateTime?: string;
  venueName?: string;
  theme: ThemeId;
}

function escapePdfLiteral(input: string): string {
  return input.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

/**
 * Pure TypeScript PDF-1.4 generator embedding a JPEG invitation card with a full-page clickable
 * /URI Link annotation so relatives tapping anywhere on the card in WhatsApp launch the Live 3D link.
 */
export function buildClickableInvitationPdfBytes(opts: {
  jpegBytes: Uint8Array;
  imgWidth: number;
  imgHeight: number;
  targetUrl: string;
  title: string;
}): Uint8Array {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;

  const pushText = (s: string) => {
    const b = enc.encode(s);
    chunks.push(b);
    offset += b.byteLength;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    offset += b.byteLength;
  };

  const pageW = 540;
  const pageH = 760;
  const offsets: number[] = [0]; // index 0 unused (object 0)

  pushText("%PDF-1.4\n%\xFF\xFF\xFF\xFF\n");

  // 1: Catalog
  offsets[1] = offset;
  pushText("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");

  // 2: Pages
  offsets[2] = offset;
  pushText("2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");

  // 3: Page
  offsets[3] = offset;
  pushText(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] ` +
      `/Resources << /XObject << /Im0 4 0 R >> >> /Contents 6 0 R /Annots [5 0 R] >>\nendobj\n`
  );

  // 4: JPEG XObject
  offsets[4] = offset;
  pushText(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${opts.imgWidth} /Height ${opts.imgHeight} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${opts.jpegBytes.byteLength} >>\nstream\n`
  );
  pushBytes(opts.jpegBytes);
  pushText("\nendstream\nendobj\n");

  // 5: Full-page clickable URI Link Annotation
  const safeUri = escapePdfLiteral(opts.targetUrl.trim() || "https://santalive.app");
  offsets[5] = offset;
  pushText(
    `5 0 obj\n<< /Type /Annot /Subtype /Link /Rect [0 0 ${pageW} ${pageH}] ` +
      `/Border [0 0 0] /A << /Type /Action /S /URI /URI (${safeUri}) >> >>\nendobj\n`
  );

  // 6: Page Content Stream (draw full-bleed artwork)
  const contentStream = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q\n`;
  const contentLen = enc.encode(contentStream).byteLength;
  offsets[6] = offset;
  pushText(`6 0 obj\n<< /Length ${contentLen} >>\nstream\n${contentStream}endstream\nendobj\n`);

  // 7: Info dict
  const safeTitle = escapePdfLiteral((opts.title || "SantaLive 3D Invitation").slice(0, 80));
  offsets[7] = offset;
  pushText(`7 0 obj\n<< /Title (${safeTitle}) /Producer (SantaLive 3D Cards) >>\nendobj\n`);

  const xrefOffset = offset;
  pushText("xref\n0 8\n");
  pushText("0000000000 65535 f \n");
  for (let i = 1; i <= 7; i++) {
    pushText(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  pushText(`trailer\n<< /Size 8 /Root 1 0 R /Info 7 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  const total = new Uint8Array(offset);
  let pos = 0;
  for (const c of chunks) {
    total.set(c, pos);
    pos += c.byteLength;
  }
  return total;
}

/**
 * Renders a 1080x1520 luxury Royal Invitation Card canvas ready for PDF/PNG export & live previews.
 */
export async function renderLuxuryInvitationCanvas(
  card: InvitationExportMeta,
  shareUrl: string
): Promise<HTMLCanvasElement> {
  const w = 1080;
  const h = 1520;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D unavailable");

  const theme = SCENE_THEMES[card.theme] || SCENE_THEMES["snowy-village"];

  // 1. Royal Aurora Backdrop
  const bg = ctx.createLinearGradient(0, 0, w * 0.25, h);
  bg.addColorStop(0, theme.skyTop);
  bg.addColorStop(0.5, theme.skyBottom);
  bg.addColorStop(1, "#07050c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft aurora & moon glow
  const moonGlow = ctx.createRadialGradient(w * 0.5, 290, 20, w * 0.5, 290, 390);
  moonGlow.addColorStop(0, "rgba(255, 249, 214, 0.38)");
  moonGlow.addColorStop(0.45, `${theme.accentHex}33`);
  moonGlow.addColorStop(1, "transparent");
  ctx.fillStyle = moonGlow;
  ctx.fillRect(0, 0, w, 720);

  // Scattered celestial stars
  for (let i = 0; i < 120; i++) {
    const sx = ((i * 197 + 41) % (w - 80)) + 40;
    const sy = ((i * 131 + 29) % (h - 140)) + 40;
    const r = (i % 4 === 0 ? 3.2 : 1.7);
    ctx.fillStyle = i % 5 === 0 ? theme.accentHex : "rgba(255,255,255,0.75)";
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Couture Double Gold Foil Border + Corner Filigree
  ctx.strokeStyle = theme.accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, w - 72, h - 72);
  ctx.strokeStyle = "rgba(253, 230, 138, 0.45)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(54, 54, w - 108, h - 108);

  const corners: [number, number][] = [
    [68, 68],
    [w - 68, 68],
    [68, h - 68],
    [w - 68, h - 68],
  ];
  ctx.fillStyle = "#fde68a";
  ctx.font = "28px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [cx, cy] of corners) {
    ctx.fillText("✦", cx, cy);
  }

  // 3. Royal Crest Medallion
  const sealGrad = ctx.createRadialGradient(w / 2 - 18, 172, 6, w / 2, 190, 68);
  sealGrad.addColorStop(0, "#fff8d1");
  sealGrad.addColorStop(0.55, "#f5c451");
  sealGrad.addColorStop(1, "#a16207");
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(w / 2, 190, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#1e1204";
  ctx.font = "bold 44px Georgia, serif";
  ctx.fillText("✦", w / 2, 192);

  // Header Subtitle
  ctx.fillStyle = theme.accentHex;
  ctx.font = "600 22px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(`EXCLUSIVELY FOR ${card.recipientName.toUpperCase()}`, w / 2, 298);

  // 4. Headline
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 62px 'Cormorant Garamond', Georgia, serif";
  const titleWords = card.title.split(/\s+/);
  let tLine = "";
  let ty = 380;
  for (const word of titleWords) {
    const test = tLine ? `${tLine} ${word}` : word;
    if (ctx.measureText(test).width > w - 180) {
      ctx.fillText(tLine, w / 2, ty);
      tLine = word;
      ty += 74;
    } else {
      tLine = test;
    }
  }
  if (tLine) ctx.fillText(tLine, w / 2, ty);

  // 5. Embossed Ivory Parchment Panel for Message
  const panelTop = Math.max(520, ty + 62);
  const panelH = 420;
  ctx.fillStyle = "rgba(255, 249, 236, 0.96)";
  ctx.beginPath();
  ctx.roundRect(108, panelTop, w - 216, panelH, 32);
  ctx.fill();
  ctx.strokeStyle = "#f5c451";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#2b1d12";
  ctx.font = "italic 34px 'Cormorant Garamond', Georgia, serif";
  const msgWords = card.messagePlain.slice(0, 220).split(/\s+/);
  let mLine = "";
  let my = panelTop + 82;
  for (const word of msgWords) {
    const test = mLine ? `${mLine} ${word}` : word;
    if (ctx.measureText(test).width > w - 310) {
      ctx.fillText(mLine, w / 2, my);
      mLine = word;
      my += 48;
      if (my > panelTop + panelH - 115) break;
    } else {
      mLine = test;
    }
  }
  if (mLine && my <= panelTop + panelH - 105) ctx.fillText(mLine, w / 2, my);

  ctx.fillStyle = "#92400e";
  ctx.font = "bold 28px Georgia, serif";
  ctx.fillText(`With warm wishes, ${card.senderName}`, w / 2, panelTop + panelH - 52);

  // 6. Event Details + QR Box
  const detailsY = panelTop + panelH + 62;
  ctx.fillStyle = "#fde68a";
  ctx.font = "600 24px sans-serif";
  const detailLine = [card.eventDateTime?.replace("T", " · "), card.venueName].filter(Boolean).join("  ✦  ");
  if (detailLine) ctx.fillText(detailLine.slice(0, 62), w / 2, detailsY);

  // QR Frame on Left + CTA Pill on Right
  const qrBoxY = h - 375;
  const qrCanvas = document.createElement("canvas");
  await QRCode.toCanvas(qrCanvas, shareUrl || "https://santalive.app", {
    width: 196,
    margin: 2,
    color: { dark: "#070b1a", light: "#fffcf2" },
  });

  ctx.fillStyle = "#fffcf2";
  ctx.beginPath();
  ctx.roundRect(114, qrBoxY, 212, 212, 22);
  ctx.fill();
  ctx.drawImage(qrCanvas, 122, qrBoxY + 8, 196, 196);

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("Your 3D Live World Awaits", 364, qrBoxY + 46);
  ctx.fillStyle = "rgba(255,255,255,0.78)";
  ctx.font = "22px sans-serif";
  ctx.fillText("Tap anywhere on this card or scan", 364, qrBoxY + 92);
  ctx.fillText("to enter the 3D Santa, Aurora & Music", 364, qrBoxY + 124);

  // Primary Interactive Pill Button inside artwork
  const btnGrad = ctx.createLinearGradient(364, qrBoxY + 150, w - 114, qrBoxY + 210);
  btnGrad.addColorStop(0, "#fef3c7");
  btnGrad.addColorStop(0.5, "#fcd34d");
  btnGrad.addColorStop(1, "#f59e0b");
  ctx.fillStyle = btnGrad;
  ctx.beginPath();
  ctx.roundRect(364, qrBoxY + 152, w - 480, 62, 31);
  ctx.fill();

  ctx.fillStyle = "#090d16";
  ctx.textAlign = "center";
  ctx.font = "bold 23px sans-serif";
  ctx.fillText("✦ TAP TO OPEN LIVE 3D CARD →", 364 + (w - 480) / 2, qrBoxY + 184);

  // Footer
  ctx.fillStyle = "rgba(255,255,255,0.52)";
  ctx.font = "18px monospace";
  ctx.fillText(shareUrl.replace(/^https?:\/\//, "").slice(0, 64), w / 2, h - 88);

  return canvas;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export async function downloadClickableCardPdf(
  card: InvitationExportMeta,
  shareUrl: string,
  slug: string
): Promise<void> {
  const canvas = await renderLuxuryInvitationCanvas(card, shareUrl);
  const jpegBlob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("JPEG encode failed"))), "image/jpeg", 0.92)
  );
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const pdfBytes = buildClickableInvitationPdfBytes({
    jpegBytes,
    imgWidth: canvas.width,
    imgHeight: canvas.height,
    targetUrl: shareUrl,
    title: card.title,
  });
  const copy = new Uint8Array(pdfBytes.byteLength);
  copy.set(pdfBytes);
  triggerBlobDownload(new Blob([copy], { type: "application/pdf" }), `${slug}-royal-3d-invite.pdf`);
}

export async function downloadLuxuryPosterPng(
  card: InvitationExportMeta,
  shareUrl: string,
  slug: string
): Promise<void> {
  const canvas = await renderLuxuryInvitationCanvas(card, shareUrl);
  const pngBlob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG encode failed"))), "image/png")
  );
  triggerBlobDownload(pngBlob, `${slug}-royal-preview.png`);
}

export async function shareCardImageToWhatsApp(
  card: InvitationExportMeta,
  shareUrl: string,
  slug: string
): Promise<"native-share" | "whatsapp-web"> {
  const canvas = await renderLuxuryInvitationCanvas(card, shareUrl);
  const pngBlob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG encode failed"))), "image/png")
  );
  const file = new File([pngBlob], `${slug}-royal-preview.png`, { type: "image/png" });
  const text = `✨ ${card.title}\nFor ${card.recipientName} from ${card.senderName}\nTap to open your Live 3D Experience:\n${shareUrl}`;

  if (typeof navigator !== "undefined" && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ title: card.title, text, files: [file] });
      return "native-share";
    } catch {
      // User cancelled or browser blocked files share; fall back cleanly below
    }
  }

  triggerBlobDownload(pngBlob, `${slug}-royal-preview.png`);
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  return "whatsapp-web";
}
