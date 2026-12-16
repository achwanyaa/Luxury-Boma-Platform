import { describe, expect, it } from "vitest";
import { convert, formatMoney, monthlyRepayment, projectInvestment, rentEstimate, rentPerSqFt, type FxRates } from "../src/lib/portal/money";

const RATES: FxRates = { KES: 1, USD: 0.0077, EUR: 0.0066, GBP: 0.0058, AED: 0.0284 };

describe("money", () => {
  it("converts through Kenya shillings", () => {
    expect(convert(1000, "KES", "KES", RATES)).toBe(1000);
    expect(convert(1_000_000, "KES", "USD", RATES)).toBeCloseTo(7700);
    expect(convert(100, "USD", "KES", RATES)).toBeCloseTo(12987.01, 1);
    expect(convert(100, "JPY", "KES", RATES)).toBeNull();
  });

  it("formats amounts, rounding converted ones to three figures", () => {
    expect(formatMoney(480000, "KES", "month")).toBe("KES 480,000 / month");
    expect(formatMoney(14500000, "KES")).toBe("KES 14,500,000");
    expect(formatMoney(111_650.4, "USD", null, true)).toBe("USD 112,000");
  });

  it("works out a godown's rent per square foot", () => {
    // 480,000 a month over 920 m² (9,903 sq ft) is about KES 48.5 a sq ft.
    expect(rentPerSqFt(480000, "month", 920)).toBeCloseTo(48.47, 1);
    expect(rentPerSqFt(480000 * 12, "year", 920)).toBeCloseTo(48.47, 1);
    expect(rentPerSqFt(480000, "total", 920)).toBeNull();
    expect(rentPerSqFt(480000, "month", 0)).toBeNull();
  });

  it("estimates rent for a size and a number of months", () => {
    expect(rentEstimate(10000, 35, 12)).toEqual({ monthly: 350000, total: 4200000 });
    expect(rentEstimate(10000, 35, 2.9)).toEqual({ monthly: 350000, total: 700000 });
    expect(rentEstimate(-5, 35, 12)).toEqual({ monthly: 0, total: 0 });
  });

  it("gives the standard monthly mortgage repayment", () => {
    // KES 10m at 12% over 20 years: about KES 110,109 a month.
    expect(monthlyRepayment(10_000_000, 12, 20)).toBeCloseTo(110108.6, 0);
    expect(monthlyRepayment(1_200_000, 0, 10)).toBe(10000);
    expect(monthlyRepayment(0, 12, 20)).toBe(0);
    expect(monthlyRepayment(1_000_000, 12, 0)).toBe(0);
  });
});

describe("investment projection", () => {
  it("grows value and adds up rent on the value each year", () => {
    const [one, two] = projectInvestment(10_000_000, 6, 5, [1, 2]);
    expect(one.value).toBeCloseTo(10_500_000);
    expect(one.rentToDate).toBeCloseTo(600_000);
    expect(one.gain).toBeCloseTo(1_100_000);
    expect(two.value).toBeCloseTo(11_025_000);
    expect(two.rentToDate).toBeCloseTo(600_000 + 630_000);
  });

  it("shows a loss in value when prices fall", () => {
    const [row] = projectInvestment(10_000_000, 0, -2, [1]);
    expect(row.value).toBeCloseTo(9_800_000);
    expect(row.gain).toBeCloseTo(-200_000);
  });
});
