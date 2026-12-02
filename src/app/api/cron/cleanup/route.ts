import { NextRequest, NextResponse } from "next/server";
import { dbStore } from "@/lib/db/store";

function isAuthorized(req: NextRequest): boolean {
  const expected = process.env.CRON_SECRET;
  if (!expected) return true;
  const authHeader = req.headers.get("authorization") || "";
  const urlSecret = new URL(req.url).searchParams.get("secret") || "";
  return authHeader === `Bearer ${expected}` || urlSecret === expected;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const expiredCount = dbStore.cleanupExpired();
  return NextResponse.json({
    ok: true,
    expiredCount,
    ranAt: new Date().toISOString(),
  });
}

export async function POST(req: NextRequest) {
  return GET(req);
}
