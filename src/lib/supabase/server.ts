import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function readEnv(name: string): string {
  return process.env[name]?.trim() || "";
}

function assertServerContext(): void {
  if (typeof window !== "undefined") {
    throw new Error(
      "src/lib/supabase/server.ts must only be used in server-side code."
    );
  }
}

export function isSupabaseServerConfigured(): boolean {
  assertServerContext();
  return Boolean(
    readEnv("NEXT_PUBLIC_SUPABASE_URL") && readEnv("SUPABASE_SERVICE_ROLE_KEY")
  );
}

export function getSupabaseStorageBucket(): string {
  assertServerContext();
  return readEnv("SUPABASE_STORAGE_BUCKET") || "complaint-photos";
}

/**
 * Server-only Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
 * Must NEVER be imported from client components.
 */
export function getSupabaseServerClient(): SupabaseClient | null {
  assertServerContext();
  const url = readEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = readEnv("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceRoleKey) {
    return null;
  }
  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
