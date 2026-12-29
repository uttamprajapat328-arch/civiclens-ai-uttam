import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth/rateLimit";
import {
  clearAuthCookie,
  ensureAndLoadProfile,
  getSupabaseAuthClient,
  setAuthCookie,
} from "@/lib/auth/session";
import { adminLoginSchema } from "@/lib/validation";

export const runtime = "nodejs";

const WINDOW_15_MIN_MS = 15 * 60 * 1000;

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const validated = adminLoginSchema.safeParse(rawBody);
  if (!validated.success) {
    return NextResponse.json(
      { error: validated.error.issues[0]?.message || "Invalid credentials." },
      { status: 400 }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit({
    key: `admin-login-ip:${ip}`,
    limit: 8,
    windowMs: WINDOW_15_MIN_MS,
  });
  if (!ipLimit.allowed) {
    return NextResponse.json(
      {
        error: "Too many sign-in attempts. Please wait before trying again.",
        retryAfterSeconds: ipLimit.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  const authClient = getSupabaseAuthClient();
  if (!authClient) {
    return NextResponse.json(
      { error: "Supabase authentication is not configured on the server." },
      { status: 503 }
    );
  }

  try {
    // Never log passwords or access tokens.
    const { data, error } = await authClient.auth.signInWithPassword({
      email: validated.data.email,
      password: validated.data.password,
    });

    if (error || !data.session || !data.user) {
      console.error(
        `[Auth/AdminLogin] Supabase sign-in failed status=${error?.status ?? "none"}`
      );
      return NextResponse.json(
        { error: "Invalid admin email or password." },
        { status: 401 }
      );
    }

    // Server-side role verification strictly from public.profiles.
    const profileUser = await ensureAndLoadProfile(data.user);
    if (profileUser.role !== "admin") {
      const denied = NextResponse.json(
        {
          error:
            "Access denied. This account does not have administrator privileges.",
        },
        { status: 403 }
      );
      clearAuthCookie(denied, request);
      return denied;
    }

    const response = NextResponse.json({
      user: profileUser,
    });
    setAuthCookie(
      response,
      data.session.access_token,
      request,
      data.session.expires_in ?? 3600
    );
    return response;
  } catch (err) {
    console.error(
      `[Auth/AdminLogin] Server error: ${err instanceof Error ? err.message : "unknown"}`
    );
    return NextResponse.json(
      { error: "Unable to verify admin account right now. Please try again." },
      { status: 500 }
    );
  }
}
