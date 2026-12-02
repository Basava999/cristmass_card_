import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/security";

const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "audio/webm",
  "audio/mp4",
  "audio/mpeg",
  "audio/ogg",
  "audio/wav",
  "video/mp4",
  "video/webm",
]);

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB ceiling

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  if (!checkRateLimit(`upload:${ip}`, 20, 60_000)) {
    return NextResponse.json({ error: "Too many uploads" }, { status: 429 });
  }

  try {
    const form = await req.formData();
    const file = form.get("file");
    const kind = String(form.get("kind") || "photo");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json({ error: `Unsupported file type: ${file.type}` }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: "File exceeds 8 MB limit" }, { status: 400 });
    }

    const ext = (file.name.split(".").pop() || "bin").replace(/[^a-z0-9]/gi, "").slice(0, 6) || "bin";
    const fileName = `${kind}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;

    // Store locally inside public/uploads for zero-config local execution (replace with signed R2 PUT in production)
    const dir = path.join(process.cwd(), "public", "uploads");
    fs.mkdirSync(dir, { recursive: true });
    const bytes = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(dir, fileName), bytes);

    return NextResponse.json({
      id: `ast-${crypto.randomUUID().slice(0, 8)}`,
      kind,
      url: `/uploads/${fileName}`,
      bytes: file.size,
      moderationStatus: "approved",
      storageProvider: process.env.R2_BUCKET_NAME && process.env.R2_ACCESS_KEY_ID ? "r2-stub" : "local",
    });
  } catch {
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
