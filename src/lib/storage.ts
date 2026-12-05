import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getSupabaseAdmin } from "./db/supabase-sync";

export type StorageProvider = "cloudflare-r2" | "supabase-storage" | "local-disk";

export function getActiveStorageProvider(): StorageProvider {
  if (
    process.env.R2_ACCOUNT_ID &&
    process.env.R2_ACCESS_KEY_ID &&
    process.env.R2_SECRET_ACCESS_KEY &&
    process.env.R2_BUCKET_NAME
  ) {
    return "cloudflare-r2";
  }
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return "supabase-storage";
  }
  return "local-disk";
}

function hmacSha256(key: crypto.BinaryLike, data: string): Buffer {
  return crypto.createHmac("sha256", key).update(data, "utf8").digest();
}

function sha256Hex(data: Buffer | string): string {
  return crypto.createHash("sha256").update(data).digest("hex");
}

async function putToCloudflareR2(opts: {
  bytes: Buffer;
  storageKey: string;
  contentType: string;
}): Promise<string | null> {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) return null;

  const host = `${accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${bucket}/${opts.storageKey}`;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";
  const payloadHash = "UNSIGNED-PAYLOAD";

  const canonicalHeaders =
    `host:${host}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n`;
  const signedHeaders = "host;x-amz-content-sha256;x-amz-date";

  const canonicalRequest = [
    "PUT",
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, region);
  const kService = hmacSha256(kRegion, service);
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = crypto.createHmac("sha256", kSigning).update(stringToSign, "utf8").digest("hex");

  const authorization =
    `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}, ` +
    `SignedHeaders=${signedHeaders}, Signature=${signature}`;

  const res = await fetch(`https://${host}${canonicalUri}`, {
    method: "PUT",
    headers: {
      Host: host,
      "Content-Type": opts.contentType,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      Authorization: authorization,
    },
    body: new Uint8Array(opts.bytes),
  });

  if (!res.ok) {
    console.error("[SantaLive R2] Upload failed:", res.status, await res.text());
    return null;
  }

  const cdnBase = process.env.NEXT_PUBLIC_CDN_URL?.replace(/\/$/, "");
  return cdnBase
    ? `${cdnBase}/${opts.storageKey}`
    : `https://${bucket}.${accountId}.r2.cloudflarestorage.com/${opts.storageKey}`;
}

export async function uploadMediaAsset(opts: {
  bytes: Buffer;
  fileName: string;
  contentType: string;
  kind: string;
}): Promise<{ url: string; storageKey: string; provider: StorageProvider }> {
  const storageKey = `uploads/${opts.fileName}`;
  const provider = getActiveStorageProvider();

  if (provider === "cloudflare-r2") {
    try {
      const r2Url = await putToCloudflareR2({
        bytes: opts.bytes,
        storageKey,
        contentType: opts.contentType,
      });
      if (r2Url) {
        return { url: r2Url, storageKey, provider: "cloudflare-r2" };
      }
    } catch (err) {
      console.error("[SantaLive R2] Falling back after upload error:", err);
    }
  }

  const sb = getSupabaseAdmin();
  if (sb) {
    try {
      const bucket = process.env.R2_BUCKET_NAME || "santalive-assets";
      const { error } = await sb.storage.from(bucket).upload(storageKey, opts.bytes, {
        contentType: opts.contentType,
        upsert: true,
      });
      if (!error) {
        const { data } = sb.storage.from(bucket).getPublicUrl(storageKey);
        if (data?.publicUrl) {
          return { url: data.publicUrl, storageKey, provider: "supabase-storage" };
        }
      } else {
        console.error("[SantaLive Supabase Storage] Upload error:", error.message);
      }
    } catch (err) {
      console.error("[SantaLive Supabase Storage] Falling back to disk:", err);
    }
  }

  if (process.env.VERCEL) {
    if (opts.bytes.byteLength <= 450 * 1024) {
      return {
        url: `data:${opts.contentType};base64,${opts.bytes.toString("base64")}`,
        storageKey,
        provider: "local-disk",
      };
    }
    throw new Error("Configure Supabase Storage or Cloudflare R2 env vars for uploads > 450 KB on Vercel");
  }

  const dir = path.join(process.cwd(), "public", "uploads");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, opts.fileName), opts.bytes);

  return {
    url: `/uploads/${opts.fileName}`,
    storageKey,
    provider: "local-disk",
  };
}
