import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbStore } from "@/lib/db/store";
import { cleanPlainText } from "@/lib/security";

const SESSION_COOKIE = "santalive_uid";

const LoginSchema = z.object({
  email: z.string().trim().email().max(120),
  name: z.string().trim().max(60).optional(),
  referredByCode: z.string().trim().max(24).optional(),
});

export async function GET() {
  const cookieStore = await cookies();
  const uid = cookieStore.get(SESSION_COOKIE)?.value;
  const user = (uid && dbStore.getUserById(uid)) || dbStore.getUserById("user-demo-creator");
  return NextResponse.json({
    user,
    authenticated: Boolean(uid && user),
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = LoginSchema.parse(body);
    const user = dbStore.getOrCreateUser(
      parsed.email,
      parsed.name ? cleanPlainText(parsed.name, 60) : undefined,
      parsed.referredByCode
    );

    const res = NextResponse.json({ user, authenticated: true });
    res.cookies.set(SESSION_COOKIE, user.id, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
