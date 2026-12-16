import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { adminPath, SET_PASSWORD_PATH, SIGN_IN_PATH } from "@/lib/console/access";
import { createClient } from "@/lib/supabase/server";

// A reset or set-up link lands here. It turns the one-time token into a
// session (password level only), then sends the person to choose a password.
// Two kinds of link arrive: ones the super admin makes in Staff (token_hash,
// work on any device) and Supabase's reset email (code, same browser).

const TYPES: EmailOtpType[] = ["recovery", "invite", "magiclink", "email"];

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  const code = params.get("code");
  const supabase = await createClient();

  let ok = false;
  if (tokenHash && type && TYPES.includes(type)) {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  } else if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  }

  const target = ok ? adminPath(SET_PASSWORD_PATH) : `${adminPath(SIGN_IN_PATH)}?reason=link`;
  return NextResponse.redirect(new URL(target, request.url), 303);
}
