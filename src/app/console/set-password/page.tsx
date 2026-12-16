import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { adminPath, SIGN_IN_PATH } from "@/lib/console/access";
import { findAnyStaff, NOT_STAFF_PATH } from "@/lib/console/staff";
import { MIN_PASSWORD } from "@/lib/console/staff-rules";
import { createClient } from "@/lib/supabase/server";
import { ui } from "../ui";
import { SetPasswordForm } from "./set-password-form";

export const metadata: Metadata = { title: "Set your password" };

export default function SetPasswordPage() {
  return (
    <main className={ui.narrowMain}>
      <Suspense fallback={<p className={ui.lead}>Loading…</p>}>
        <SetPassword />
      </Suspense>
    </main>
  );
}

async function SetPassword() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect(adminPath(SIGN_IN_PATH));
  if (!(await findAnyStaff(supabase, claims.sub))) redirect(NOT_STAFF_PATH);

  // With an authenticator app set up, the new password also needs its code.
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const app = factors?.totp[0];
  const needsCode = Boolean(app) && claims.aal !== "aal2";

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className={ui.h1}>Set your password</h1>
        <p className={ui.lead}>
          {typeof claims.email === "string" ? `For ${claims.email}. ` : ""}At least {MIN_PASSWORD} characters. A short
          sentence you&apos;ll remember works well.
        </p>
      </div>
      <SetPasswordForm factorId={needsCode ? app!.id : null} />
    </>
  );
}
