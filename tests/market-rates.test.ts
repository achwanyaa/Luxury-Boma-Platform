import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { anon, as, createDatabase, rows, user } from "./helpers/db";

const LB_ADMIN = "a0000000-0000-4000-8000-000000000001";
const LB_EDITOR = "a0000000-0000-4000-8000-000000000002";
const STAFF = "a0000000-0000-4000-8000-000000000003";
const CLIENT = "c0000000-0000-4000-8000-000000000001";

const admin = user(LB_ADMIN, { twoFactor: true });
const editor = user(LB_EDITOR, { twoFactor: true });
const clientStaff = user(STAFF, { twoFactor: true });

let db: PGlite;

beforeAll(async () => {
  db = await createDatabase();
  await db.exec(`
    insert into auth.users (id) values ('${LB_ADMIN}'), ('${LB_EDITOR}'), ('${STAFF}');
    insert into public.clients (id, slug, name, licence_status) values ('${CLIENT}', 'client', 'Client', 'active');
    insert into public.staff_members (user_id, client_id, role) values
      ('${LB_ADMIN}', null, 'lb_admin'),
      ('${LB_EDITOR}', null, 'lb_editor'),
      ('${STAFF}', '${CLIENT}', 'client_staff');
    insert into public.market_rates (kind, label, rate_low, rate_high, source, as_of, active) values
      ('mortgage_rate', 'Retired bank', 12, 12, 'Old source', date '2026-01-01', false);
  `);
});

const insertSql = `insert into public.market_rates (kind, label, rate_low, rate_high, source, as_of)
  values ('godown_rent_sqft', 'Test area', 30, 40, 'Test listings', date '2026-12-16') returning id`;

describe("market rates", () => {
  it("ship with researched godown rents and bank mortgage rates", async () => {
    const found = await rows<{ kind: string; n: number }>(
      db,
      `select kind, count(*)::int as n from public.market_rates where active group by kind order by kind`,
    );
    expect(found.map((r) => r.kind)).toEqual(["godown_rent_sqft", "mortgage_rate", "price_growth", "rental_yield"]);
    expect(found.every((r) => r.n > 0)).toBe(true);
  });

  it("are readable by the public, active rows only", async () => {
    const seen = await as(db, anon, (tx) =>
      rows<{ label: string }>(tx, `select label from public.market_rates`),
    );
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.map((r) => r.label)).not.toContain("Retired bank");
  });

  it("can be changed by a LuxuryBoma admin, and every change is audited", async () => {
    const audited = await as(db, admin, async (tx) => {
      const [created] = await rows<{ id: string }>(tx, insertSql);
      await tx.query(`update public.market_rates set rate_high = 45 where id = $1`, [created.id]);
      await tx.query(`delete from public.market_rates where id = $1`, [created.id]);
      return rows<{ action: string }>(
        tx,
        `select action from public.audit_log where table_name = 'market_rates' and row_id = $1 order by id`,
        [created.id],
      );
    });
    expect(audited.map((r) => r.action)).toEqual(["INSERT", "UPDATE", "DELETE"]);
  });

  it("cannot be changed by an editor, client staff, a signed-in visitor or the public", async () => {
    for (const caller of [editor, clientStaff, user(LB_ADMIN), anon]) {
      await expect(as(db, caller, (tx) => tx.query(insertSql))).rejects.toThrow();
      const changed = await as(db, caller, async (tx) => {
        const result = await tx.query(`update public.market_rates set rate_low = 0`).catch(() => ({ affectedRows: 0 }));
        return result.affectedRows ?? 0;
      });
      expect(changed).toBe(0);
    }
  });

  it("refuse a range that runs backwards", async () => {
    await expect(
      db.query(`insert into public.market_rates (kind, label, rate_low, rate_high, source, as_of)
        values ('mortgage_rate', 'Bad', 15, 10, 'x', current_date)`),
    ).rejects.toThrow();
  });
});

describe("property types", () => {
  it("limit a property to godown, apartment or house", async () => {
    await expect(
      db.query(`insert into public.properties (client_id, reference, slug, name, property_type)
        values ('${CLIENT}', 'X-1', 'x-1', 'X', 'office')`),
    ).rejects.toThrow();
    await db.query(`insert into public.properties (client_id, reference, slug, name, property_type)
      values ('${CLIENT}', 'X-2', 'x-2', 'Flat', 'apartment')`);
  });

  it("give apartments and houses their own facts, and godowns keep theirs", async () => {
    const keysFor = async (type: string) =>
      (
        await rows<{ key: string }>(
          db,
          `select key from public.spec_definitions where applies_to @> array[$1]::text[] order by sort_order`,
          [type],
        )
      ).map((r) => r.key);
    const godown = await keysFor("godown");
    const apartment = await keysFor("apartment");
    const house = await keysFor("house");
    expect(godown).toContain("clear_height");
    expect(godown).not.toContain("bedrooms");
    expect(apartment).toEqual(expect.arrayContaining(["bedrooms", "bathrooms", "built_up_area", "service_charge", "title_deed"]));
    expect(apartment).not.toContain("land_area");
    expect(house).toContain("land_area");
    expect(apartment).not.toContain("clear_height");
  });

  it("refuse a fact that applies to an unknown type or to none", async () => {
    await expect(
      db.query(`update public.spec_definitions set applies_to = array['office'] where key = 'bedrooms'`),
    ).rejects.toThrow();
    await expect(
      db.query(`update public.spec_definitions set applies_to = array[]::text[] where key = 'bedrooms'`),
    ).rejects.toThrow();
  });
});

describe("investment rates", () => {
  it("ship a rental yield and a price growth figure for apartments and for houses", async () => {
    const found = await rows<{ kind: string; property_type: string }>(
      db,
      `select kind, property_type from public.market_rates where kind in ('rental_yield', 'price_growth') order by property_type, kind`,
    );
    expect(found).toEqual([
      { kind: "price_growth", property_type: "apartment" },
      { kind: "rental_yield", property_type: "apartment" },
      { kind: "price_growth", property_type: "house" },
      { kind: "rental_yield", property_type: "house" },
    ]);
  });

  it("must name their property type, and only they may", async () => {
    await expect(
      db.query(`insert into public.market_rates (kind, label, rate_low, rate_high, source, as_of)
        values ('rental_yield', 'No type', 5, 5, 'x', current_date)`),
    ).rejects.toThrow();
    await expect(
      db.query(`insert into public.market_rates (kind, property_type, label, rate_low, rate_high, source, as_of)
        values ('mortgage_rate', 'house', 'Typed bank', 12, 12, 'x', current_date)`),
    ).rejects.toThrow();
  });

  it("allow falling prices but no other negative rate", async () => {
    await db.query(`insert into public.market_rates (kind, property_type, label, rate_low, rate_high, source, as_of)
      values ('price_growth', 'apartment', 'Falling', -2.5, -1, 'x', current_date)`);
    await expect(
      db.query(`insert into public.market_rates (kind, label, rate_low, rate_high, source, as_of)
        values ('mortgage_rate', 'Negative', -1, 2, 'x', current_date)`),
    ).rejects.toThrow();
  });
});
