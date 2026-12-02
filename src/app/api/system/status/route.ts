import { NextResponse } from "next/server";
import { getActiveStorageProvider } from "@/lib/storage";

export async function GET() {
  return NextResponse.json({
    database:
      process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
        ? "supabase"
        : "local-json",
    storage: getActiveStorageProvider(),
    payments:
      process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
        ? "razorpay-live"
        : "upi-sandbox",
    webhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
    aiMode: process.env.LLM_API_KEY ? "llm-api" : "multilingual-templates",
    cronProtected: Boolean(process.env.CRON_SECRET),
    adminProtected: Boolean(process.env.ADMIN_SECRET),
  });
}
