import { NextResponse, type NextRequest } from "next/server";
import { safeAppPath } from "@/lib/auth/redirects";
import { getAppUrl } from "@/lib/env";
import { ensureProfile } from "@/lib/profile/service";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const next = safeAppPath(request.nextUrl.searchParams.get("next"), { allowPasswordReset: true });
  const code = request.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.redirect(new URL("/login?error=confirmation", getAppUrl()));

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return NextResponse.redirect(new URL("/login?error=confirmation", getAppUrl()));

  const { data } = await supabase.auth.getUser();
  if (!data.user) return NextResponse.redirect(new URL("/login?error=confirmation", getAppUrl()));
  await ensureProfile(data.user);
  const response = NextResponse.redirect(new URL(next, getAppUrl()));
  if (next === "/reset-password") {
    response.cookies.set("fintrack-password-recovery", "1", {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 900,
    });
  }
  return response;
}
