import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { anon, as, createDatabase, rows, user } from "./helpers/db";

// The sales pipeline: a client's own staff and LuxuryBoma staff, with
// two-factor, and nobody else.
const A = "aaaaaaaa-0000-4000-8000-000000000000";
const B = "bbbbbbbb-0000-4000-8000-000000000000";
const A_LIVE = "aaaaaaaa-0000-4000-8000-000000000001";
const B_LIVE = "bbbbbbbb-0000-4000-8000-000000000001";
const LB_ADMIN = "11111111-0000-4000-8000-000000000001";
const STAFF_A = "22222222-0000-4000-8000-00000000000a";

const lbAdmin = user(LB_ADMIN, { twoFactor: true });
const staffA = user(STAFF_A, { twoFactor: true });
const staffANoTwoFactor = user(STAFF_A);

let db: PGlite;

beforeAll(async () => {
  db = await createDatabase();
  await db.exec(`
    insert into auth.users (id) values ('${LB_ADMIN}'), ('${STAFF_A}');
    insert into public.clients (id, slug, name, licence_status) values
      ('${A}', 'client-a', 'Client A', 'active'), ('${B}', 'client-b', 'Client B', 'active');
    insert into public.staff_members (user_id, client_id, role) values
      ('${LB_ADMIN}', null, 'lb_admin'), ('${STAFF_A}', '${A}', 'client_staff');
    insert into public.properties (id, client_id, reference, slug, name, status, site_visited_on) values
      ('${A_LIVE}', '${A}', 'A-1', 'a-live', 'A live', 'live', date '2026-12-01'),
      ('${B_LIVE}', '${B}', 'B-1', 'b-live', 'B live', 'live', date '2026-12-01');
  `);
});

const insert = (client: string, property: string | null = null) =>
  `insert into public.enquiries (client_id, property_id, name, contact, channel)
   values ('${client}', ${property ? `'${property}'` : "null"}, 'Wanjiku', '+254711000000', 'whatsapp') returning id, stage, created_by`;

describe("enquiries", () => {
  it("let a client's sales staff log and move their own enquiries", async () => {
    const result = await as(db, staffA, async (tx) => {
      const [row] = await rows<{ id: string; stage: string; created_by: string }>(tx, insert(A, A_LIVE));
      await tx.query(`update public.enquiries set stage = 'won' where id = $1`, [row.id]);
      const [won] = await rows<{ closed_at: string | null }>(tx, `select closed_at from public.enquiries where id = $1`, [row.id]);
      await tx.query(`update public.enquiries set stage = 'offer' where id = $1`, [row.id]);
      const [reopened] = await rows<{ closed_at: string | null }>(tx, `select closed_at from public.enquiries where id = $1`, [row.id]);
      return { row, won, reopened };
    });
    expect(result.row.stage).toBe("new");
    expect(result.row.created_by).toBe(STAFF_A);
    expect(result.won.closed_at).not.toBeNull();
    expect(result.reopened.closed_at).toBeNull();
  });

  it("refuse another client's enquiry, or a link to another client's property", async () => {
    await expect(as(db, staffA, (tx) => tx.query(insert(B)))).rejects.toThrow();
    await expect(as(db, staffA, (tx) => tx.query(insert(A, B_LIVE)))).rejects.toThrow();
  });

  it("are closed to the public, to visitors and to staff without two-factor", async () => {
    await db.query(insert(A));
    for (const caller of [anon, user("99999999-0000-4000-8000-000000000000"), staffANoTwoFactor]) {
      const seen = await as(db, caller, (tx) =>
        rows(tx, `select id from public.enquiries`).catch(() => [] as unknown[]),
      );
      expect(seen).toEqual([]);
      await expect(as(db, caller, (tx) => tx.query(insert(A)))).rejects.toThrow();
    }
  });

  it("are visible to the LuxuryBoma admin across clients, and erasable", async () => {
    await db.query(insert(B));
    const counts = await as(db, lbAdmin, async (tx) => {
      const before = await rows<{ n: number }>(tx, `select count(distinct client_id)::int as n from public.enquiries`);
      await tx.query(`delete from public.enquiries where client_id = $1`, [B]);
      const after = await rows<{ n: number }>(tx, `select count(*)::int as n from public.enquiries where client_id = $1`, [B]);
      return { before: before[0].n, after: after[0].n };
    });
    expect(counts).toEqual({ before: 2, after: 0 });
  });

  it("keep an audit trail of every change", async () => {
    const actions = await as(db, lbAdmin, async (tx) => {
      const [row] = await rows<{ id: string }>(tx, insert(A));
      await tx.query(`update public.enquiries set stage = 'contacted' where id = $1`, [row.id]);
      await tx.query(`delete from public.enquiries where id = $1`, [row.id]);
      return rows<{ action: string; client_id: string }>(
        tx,
        `select action, client_id from public.audit_log where table_name = 'enquiries' and row_id = $1 order by id`,
        [row.id],
      );
    });
    expect(actions.map((a) => a.action)).toEqual(["INSERT", "UPDATE", "DELETE"]);
    expect(actions.every((a) => a.client_id === A)).toBe(true);
  });
});

describe("table rights", () => {
  it("give the public nothing on enquiries and only reading on market rates, and nobody TRUNCATE", async () => {
    const [r] = await rows<Record<string, boolean>>(
      db,
      `select
         has_table_privilege('anon', 'public.enquiries', 'select') as anon_enquiries,
         has_table_privilege('anon', 'public.market_rates', 'insert') as anon_rates_insert,
         has_table_privilege('anon', 'public.market_rates', 'select') as anon_rates_select,
         has_table_privilege('authenticated', 'public.enquiries', 'truncate') as auth_truncate,
         has_table_privilege('authenticated', 'public.enquiries', 'delete') as auth_delete`,
    );
    expect(r).toEqual({
      anon_enquiries: false,
      anon_rates_insert: false,
      anon_rates_select: true,
      auth_truncate: false,
      auth_delete: true,
    });
  });
});

describe("exact location", () => {
  it("hides the address and exact point from the public, and offers a rounded one", async () => {
    await db.query(`update public.properties set address = 'Plot 7, Kamakis Road', latitude = -1.14567, longitude = 36.96123 where id = $1`, [A_LIVE]);
    await expect(as(db, anon, (tx) => tx.query(`select address from public.properties`))).rejects.toThrow();
    await expect(as(db, anon, (tx) => tx.query(`select latitude from public.properties`))).rejects.toThrow();
    const [point] = await as(db, anon, (tx) =>
      rows<{ area_lat: string; area_lng: string }>(tx, `select area_lat, area_lng from public.properties where id = $1`, [A_LIVE]),
    );
    expect([Number(point.area_lat), Number(point.area_lng)]).toEqual([-1.15, 36.96]);
  });
});

describe("page views", () => {
  it("are readable only by the client's staff and LuxuryBoma, and writable by nobody but the server", async () => {
    await db.query(
      `insert into public.page_views (client_id, property_id, kind, path) values ($1, $2, 'view', '/properties/a-live'), ($3, null, 'view', '/')`,
      [A, A_LIVE, B],
    );
    const staffSees = await as(db, staffA, (tx) => rows<{ client_id: string }>(tx, `select client_id from public.page_views`));
    expect(staffSees.map((r) => r.client_id)).toEqual([A]);
    const adminSees = await as(db, lbAdmin, (tx) => rows(tx, `select id from public.page_views`));
    expect(adminSees.length).toBe(2);
    await expect(as(db, anon, (tx) => tx.query(`select id from public.page_views`))).rejects.toThrow();
    await expect(
      as(db, staffA, (tx) => tx.query(`insert into public.page_views (client_id, kind, path) values ($1, 'view', '/')`, [A])),
    ).rejects.toThrow();
    await expect(as(db, lbAdmin, (tx) => tx.query(`delete from public.page_views`))).rejects.toThrow();
  });
});
