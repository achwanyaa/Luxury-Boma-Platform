import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/console/staff";
import type { Role } from "@/lib/console/staff-rules";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ui } from "../ui";
import { AddStaffForm, StaffRowForm, type StaffView } from "./staff-forms";

export const metadata: Metadata = { title: "Staff" };

export default function StaffPage() {
  return (
    <main className={ui.wideMain}>
      <Suspense fallback={<p className={ui.lead}>Loading…</p>}>
        <Staff />
      </Suspense>
    </main>
  );
}

const day = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Nairobi" }).format(new Date(iso));

async function Staff() {
  const me = await requireAdmin();
  const supabase = await createClient();
  const admin = createAdminClient();
  const [{ data: rows }, { data: clients }, { data: users }] = await Promise.all([
    supabase.from("staff_members").select("id, user_id, role, active, display_name, client_id, created_at").order("created_at"),
    supabase.from("clients").select("id, name").order("name"),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);

  const byId = new Map((users?.users ?? []).map((u) => [u.id, u]));
  const clientName = new Map((clients ?? []).map((c) => [c.id, c.name]));
  const staff: StaffView[] = (rows ?? []).map((s) => {
    const user = byId.get(s.user_id);
    return {
      id: s.id,
      userId: s.user_id,
      email: user?.email ?? "(log-in removed)",
      displayName: s.display_name ?? "",
      role: s.role as Role,
      active: s.active,
      clientName: s.client_id ? (clientName.get(s.client_id) ?? null) : null,
      twoFactor: (user?.factors ?? []).some((f) => f.status === "verified"),
      lastSignIn: user?.last_sign_in_at ? day(user.last_sign_in_at) : null,
      isMe: s.user_id === me.userId,
    };
  });
  const lbStaff = staff.filter((s) => s.role !== "client_staff");
  const sales = staff.filter((s) => s.role === "client_staff");

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className={ui.h1}>Staff</h1>
        <p className={ui.lead}>
          Who can sign in to the console, and what they see. Everyone signs in with a password and an authenticator app.
        </p>
      </div>

      <section className={`${ui.card} flex flex-col gap-3`}>
        <h2 className={ui.h2}>Add someone</h2>
        <p className="text-sm text-muted">
          Adding them makes a one-time link. Send it on WhatsApp: they open it, choose a password, then set up an
          authenticator app (Google Authenticator or Microsoft Authenticator).
        </p>
        <AddStaffForm clients={clients ?? []} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className={ui.h2}>LuxuryBoma</h2>
        <ol className="flex flex-col gap-3">
          {lbStaff.map((s) => (
            <StaffRowForm key={s.id} staff={s} />
          ))}
        </ol>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className={ui.h2}>Clients&apos; sales teams</h2>
        {sales.length === 0 ? (
          <p className="text-body">Nobody yet. Add Realogic&apos;s sales people above with the Sales role.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {sales.map((s) => (
              <StaffRowForm key={s.id} staff={s} />
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
