import { NextResponse } from "next/server";
import { getGemmaModel, isGemmaConfigured } from "@/lib/ai/gemma4";
import { isAdminGuardEnabled } from "@/lib/adminAuth";
import { getStorageMode } from "@/lib/storage/repository";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import type { BackendHealthStatus } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  const payload: BackendHealthStatus = {
    gemma4: {
      configured: isGemmaConfigured(),
      model: getGemmaModel(),
    },
    supabase: {
      configured: isSupabaseServerConfigured(),
      mode: getStorageMode(),
    },
    adminGuard: {
      enabled: isAdminGuardEnabled(),
    },
  };

  return NextResponse.json(payload);
}
