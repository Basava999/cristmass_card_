import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { dbStore } from "@/lib/db/store";
import { SCENE_THEMES } from "@/lib/themes";

export const runtime = "nodejs";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const card = dbStore.getCardBySlug(slug);
  const title = card?.content.title || "You Received a 3D SantaLive Card";
  const recipient = card?.content.recipientName || "Special Guest";
  const sender = card?.content.senderName || "SantaLive";
  const theme = SCENE_THEMES[card?.theme || "snowy-village"] || SCENE_THEMES["snowy-village"];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "54px 70px",
          background: `linear-gradient(160deg, ${theme.skyTop} 0%, ${theme.skyBottom} 100%)`,
          color: "#ffffff",
          position: "relative",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: "22px",
            borderRadius: "28px",
            border: "2px solid rgba(245, 208, 97, 0.4)",
            display: "flex",
          }}
        />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 22, color: theme.accentHex, fontFamily: "sans-serif", letterSpacing: 4 }}>
          <span>✦ SANTALIVE 3D EXPERIENCE</span>
          <span>{theme.name.toUpperCase()}</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: "0 30px" }}>
          <div style={{ fontSize: 26, color: "#fde68a", fontFamily: "sans-serif", marginBottom: 14 }}>
            FOR {recipient.toUpperCase()}
          </div>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.12 }}>{title}</div>
          {card?.content.venueName && (
            <div style={{ marginTop: 22, fontSize: 26, color: "rgba(255,255,255,0.8)", fontFamily: "sans-serif" }}>
              📍 {card.content.venueName}
            </div>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 24, fontFamily: "sans-serif" }}>
          <span style={{ color: "#fde68a" }}>From {sender}</span>
          <span style={{ background: "#fcd34d", color: "#0f172a", padding: "10px 24px", borderRadius: 999, fontWeight: 700, fontSize: 20 }}>
            Tap to Open 3D Santa →
          </span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
