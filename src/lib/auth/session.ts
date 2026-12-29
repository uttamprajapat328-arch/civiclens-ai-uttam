import { createClient, type User } from "@supabase/supabase-js";
import type { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthUser, UserRole } from "@/lib/types";

export const ACCESS_TOKEN_COOKIE = "cl_access_token";

function readTokenFromRequest(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  return request.cookies.get(ACCESS_TOKEN_COOKIE)?.value?.trim() || null;
}

export function isHttpsRequest(request: NextRequest): boolean {
  const forwardedProto = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto) {
    return forwardedProto === "https";
  }
  return request.nextUrl.protocol === "https:";
}

export function getSupabaseAuthClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function setAuthCookie(
  response: NextResponse,
  accessToken: string,
  request: NextRequest,
  maxAgeSeconds = 3600
): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    // Respect actual request protocol so production builds work over HTTPS
    // AND over local HTTP (`next start` on http://localhost) without dropping cookies.
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: Math.max(60, Math.min(maxAgeSeconds, 60 * 60 * 24)),
  });
}

export function clearAuthCookie(
  response: NextResponse,
  request: NextRequest
): void {
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge: 0,
  });
}

function maskPhoneForDisplay(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.length <= 4) return "Citizen";
  return `Citizen ${digits.slice(-4)}`;
}

function normalizePhone(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  if (!trimmed) return null;
  return trimmed.startsWith("+") ? trimmed : `+${trimmed}`;
}

/**
 * Retrieves an existing profile by `auth.users.id` or creates a default
 * `citizen` profile. Never creates duplicate rows, never grants `admin`,
 * and never silently downgrades an existing profile on transient DB errors.
 */
export async function ensureAndLoadProfile(
  user: User,
  preferredDisplayName?: string
): Promise<AuthUser> {
  const supabase = getSupabaseServerClient();
  const phone = normalizePhone(user.phone);
  const phoneVerified = Boolean(phone && user.phone_confirmed_at);

  const fallbackName =
    preferredDisplayName?.trim() ||
    (typeof user.user_metadata?.display_name === "string"
      ? user.user_metadata.display_name.trim()
      : "") ||
    (user.email ? user.email.split("@")[0] : "") ||
    (phone ? maskPhoneForDisplay(phone) : "Citizen");

  let role: UserRole = "citizen";
  let displayName = fallbackName.slice(0, 80);

  if (!supabase) {
    throw new Error("Supabase server client is not configured.");
  }

  const { data: profile, error: profileReadErr } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profileReadErr) {
    throw new Error(
      `Failed to read user profile from database: ${profileReadErr.message}`
    );
  }

  if (profile) {
    role = profile.role === "admin" ? "admin" : "citizen";
    if (profile.display_name) {
      displayName = String(profile.display_name);
    }
    if (phone && phoneVerified) {
      const { error: syncErr } = await supabase
        .from("profiles")
        .update({
          phone,
          phone_verified_at: user.phone_confirmed_at,
        })
        .eq("id", user.id);
      if (syncErr && syncErr.code !== "42703" && syncErr.code !== "PGRST204") {
        console.error(`[Auth] Profile phone sync error code=${syncErr.code}`);
      }
    }
  } else {
    const baseInsert = {
      id: user.id,
      role: "citizen" as const,
      display_name: displayName,
    };

    const { error: insertWithPhoneErr } = await supabase
      .from("profiles")
      .upsert(
        {
          ...baseInsert,
          ...(phone ? { phone } : {}),
          ...(phone && phoneVerified
            ? { phone_verified_at: user.phone_confirmed_at }
            : {}),
        },
        { onConflict: "id" }
      );

    if (
      insertWithPhoneErr &&
      (insertWithPhoneErr.code === "42703" ||
        insertWithPhoneErr.code === "PGRST204")
    ) {
      const { error: fallbackInsertErr } = await supabase
        .from("profiles")
        .upsert(baseInsert, { onConflict: "id" });
      if (fallbackInsertErr) {
        throw new Error(
          `Failed to create default citizen profile: ${fallbackInsertErr.message}`
        );
      }
    } else if (insertWithPhoneErr) {
      throw new Error(
        `Failed to create default citizen profile: ${insertWithPhoneErr.message}`
      );
    }
  }

  return {
    id: user.id,
    email: user.email || "",
    phone,
    phoneVerified,
    displayName,
    role,
  };
}

/**
 * Verifies the caller's Supabase Auth JWT server-side and loads their
 * server-enforced profile role (`citizen` or `admin`) from `public.profiles`.
 * Returns null if unauthenticated or token is invalid/expired.
 */
export async function getAuthenticatedUser(
  request: NextRequest
): Promise<AuthUser | null> {
  const token = readTokenFromRequest(request);
  if (!token) return null;

  const supabase = getSupabaseServerClient();
  if (!supabase) return null;

  const { data: authData, error: authErr } = await supabase.auth.getUser(token);
  if (authErr || !authData.user) {
    return null;
  }

  try {
    return await ensureAndLoadProfile(authData.user);
  } catch (err) {
    console.error(
      `[Auth] Failed to resolve profile: ${err instanceof Error ? err.message : "unknown"}`
    );
    return null;
  }
}

/**
 * Only authenticated citizens with a Supabase-verified mobile number
 * may access complaint reporting, AI image analysis, creation, or verification.
 */
export function hasVerifiedCitizenPhone(user: AuthUser | null): boolean {
  return Boolean(user && user.role === "citizen" && user.phone && user.phoneVerified);
}
