import { describe, expect, it } from "vitest";
import { rateToInput, readRateForm, validateRate, type RateInput } from "../src/lib/console/market-rate-form";

const TODAY = "2026-12-17";
const base = (change: Partial<RateInput> = {}): RateInput => ({
  ...rateToInput({ kind: "godown_rent_sqft", as_of: "2026-12-16", active: true }),
  label: "Ruiru",
  rate_low: "20",
  rate_high: "40",
  source: "BuyRentKenya listings",
  ...change,
});

describe("market rate form", () => {
  it("accepts a range with its source and date", () => {
    const result = validateRate(base({ source_url: "https://www.buyrentkenya.com/x" }), TODAY);
    expect(result).toEqual({
      ok: true,
      values: expect.objectContaining({ rate_low: 20, rate_high: 40, source_url: "https://www.buyrentkenya.com/x", active: true }),
    });
  });

  it("treats a blank high end as a single rate", () => {
    const result = validateRate(base({ kind: "mortgage_rate", rate_low: "13.7", rate_high: "" }), TODAY);
    expect(result.ok && [result.values.rate_low, result.values.rate_high]).toEqual([13.7, 13.7]);
  });

  it("refuses a backwards range, a missing source, a future date and a plain http link", () => {
    const result = validateRate(base({ rate_high: "10", source: "", as_of: "2027-01-01", source_url: "http://x.com" }), TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["as_of", "rate_high", "source", "source_url"]);
  });

  it("flags a mortgage rate that can't be right", () => {
    const result = validateRate(base({ kind: "mortgage_rate", rate_low: "137", rate_high: "" }), TODAY);
    expect(result.ok).toBe(false);
  });

  it("reads the shown tick box", () => {
    const form = new FormData();
    form.set("label", " Ruiru ");
    expect(readRateForm(form)).toEqual(expect.objectContaining({ label: "Ruiru", active: "false" }));
    form.set("active", "on");
    expect(readRateForm(form).active).toBe("true");
  });
});

describe("market rate form: yields and growth", () => {
  it("needs a property type for a yield, and allows falling prices", () => {
    const noType = validateRate(base({ kind: "rental_yield", rate_low: "6.4", rate_high: "" }), TODAY);
    expect(noType.ok).toBe(false);
    if (!noType.ok) expect(noType.errors.property_type).toBeDefined();

    const falling = validateRate(base({ kind: "price_growth", property_type: "apartment", rate_low: "-2", rate_high: "" }), TODAY);
    expect(falling.ok && [falling.values.rate_low, falling.values.property_type]).toEqual([-2, "apartment"]);

    const negativeRent = validateRate(base({ rate_low: "-2" }), TODAY);
    expect(negativeRent.ok).toBe(false);
  });

  it("drops a property type from a rate that doesn't take one", () => {
    const result = validateRate(base({ property_type: "house" }), TODAY);
    expect(result.ok && result.values.property_type).toBeNull();
  });
});
