import { describe, expect, it } from "vitest";
import { changeProblem, passwordProblem, validateStaff, type StaffRow } from "../src/lib/console/staff-rules";

const CLIENT = "8342d565-ad5d-42e6-8795-d48e669ebcd6";

describe("add staff form", () => {
  it("takes a LuxuryBoma role with no client, and lower-cases the email", () => {
    const result = validateStaff({ email: " Tete@Example.com ", display_name: "Tete", role: "lb_reviewer", client_id: CLIENT });
    expect(result).toEqual({ ok: true, values: { email: "tete@example.com", display_name: "Tete", role: "lb_reviewer", client_id: null } });
  });

  it("needs a client for a sales team member", () => {
    const result = validateStaff({ email: "sales@example.com", display_name: "", role: "client_staff", client_id: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors)).toEqual(["client_id"]);
    const ok = validateStaff({ email: "sales@example.com", display_name: "", role: "client_staff", client_id: CLIENT });
    expect(ok.ok && ok.values.client_id).toBe(CLIENT);
  });

  it("refuses a bad email and an unknown role", () => {
    const result = validateStaff({ email: "not an email", display_name: "", role: "owner", client_id: "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["email", "role"]);
  });
});

describe("passwords", () => {
  it("need 10 to 72 characters, typed the same twice", () => {
    expect(passwordProblem("short", "short")).toMatch(/at least 10/);
    expect(passwordProblem("long enough pass", "long enough pasS")).toMatch(/match/);
    expect(passwordProblem("x".repeat(73), "x".repeat(73))).toMatch(/at most 72/);
    expect(passwordProblem("long enough pass", "long enough pass")).toBeNull();
  });
});

describe("staff changes", () => {
  const me: StaffRow = { id: "s1", user_id: "u1", role: "lb_admin", active: true };
  const other: StaffRow = { id: "s2", user_id: "u2", role: "lb_admin", active: true };
  const sales: StaffRow = { id: "s3", user_id: "u3", role: "client_staff", active: true };

  it("won't let an admin remove their own super admin rights", () => {
    expect(changeProblem("u1", me, { role: "lb_editor", active: true }, [me, other])).toMatch(/your own/);
    expect(changeProblem("u1", me, { role: "lb_admin", active: false }, [me, other])).toMatch(/your own/);
  });

  it("keeps at least one active super admin", () => {
    expect(changeProblem("u9", me, { role: "lb_admin", active: false }, [me, sales])).toMatch(/at least one/);
    expect(changeProblem("u1", other, { role: "lb_admin", active: false }, [me, other])).toBeNull();
  });

  it("allows ordinary changes", () => {
    expect(changeProblem("u1", sales, { role: "client_staff", active: false }, [me, sales])).toBeNull();
    expect(changeProblem("u1", me, { role: "lb_admin", active: true }, [me])).toBeNull();
  });
});
