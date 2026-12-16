// Pure rules for staff accounts: the add-staff form, passwords, and the
// changes that would lock LuxuryBoma out. Unit-tested.

export const STAFF_ROLES = ["lb_admin", "lb_reviewer", "lb_editor", "client_staff"] as const;
export type Role = (typeof STAFF_ROLES)[number];

export const ROLE_HELP: Record<Role, string> = {
  lb_admin: "Super admin: everything, including staff and market rates",
  lb_reviewer: "LuxuryBoma: enters and publishes listings",
  lb_editor: "LuxuryBoma: enters listings, can't publish",
  client_staff: "Client sales team: the leads pipeline only",
};

export const MIN_PASSWORD = 10;
/** Supabase hashes passwords with bcrypt, which reads at most 72 bytes. */
export const MAX_PASSWORD = 72;

export type StaffInput = { email: string; display_name: string; role: string; client_id: string };
export type StaffErrors = Partial<Record<keyof StaffInput, string>>;
export type StaffValues = { email: string; display_name: string | null; role: Role; client_id: string | null };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateStaff(input: StaffInput): { ok: true; values: StaffValues } | { ok: false; errors: StaffErrors } {
  const errors: StaffErrors = {};
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) errors.email = "Enter their email address.";
  if (input.display_name.trim().length > 80) errors.display_name = "Keep the name under 80 characters.";
  const role = input.role as Role;
  if (!(STAFF_ROLES as readonly string[]).includes(role)) errors.role = "Choose a role.";
  // Sales staff belong to one client; LuxuryBoma staff to none (the database checks this too).
  if (role === "client_staff" && !UUID.test(input.client_id)) errors.client_id = "Choose whose sales team they are in.";
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    values: {
      email,
      display_name: input.display_name.trim() || null,
      role,
      client_id: role === "client_staff" ? input.client_id : null,
    },
  };
}

/** Why a new password can't be used, or null. */
export function passwordProblem(password: string, confirm: string): string | null {
  if (password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  if (new TextEncoder().encode(password).length > MAX_PASSWORD) return `Use at most ${MAX_PASSWORD} characters.`;
  if (password !== confirm) return "The two passwords don't match.";
  return null;
}

export type StaffRow = { id: string; user_id: string; role: Role; active: boolean };

/**
 * Why the admin can't make this change, or null. Stops an admin locking
 * themselves out, and the last active super admin being removed.
 */
export function changeProblem(
  actorUserId: string,
  target: StaffRow,
  next: { role: Role; active: boolean },
  allStaff: StaffRow[],
): string | null {
  const losesAdmin = target.role === "lb_admin" && target.active && (next.role !== "lb_admin" || !next.active);
  if (target.user_id === actorUserId && losesAdmin) {
    return "You can't remove your own super admin rights. Ask another super admin.";
  }
  const otherAdmins = allStaff.filter((s) => s.role === "lb_admin" && s.active && s.id !== target.id).length;
  if (losesAdmin && otherAdmins === 0) return "There must always be at least one active super admin.";
  return null;
}
