import { describe, expect, it } from "vitest";
import { checkFit, fitWhatsappText, rowsByConcern, verdictReason, type Industry } from "../src/lib/portal/fit";
import type { Fact } from "../src/lib/portal/listing-model";
import { SAMPLE_INDUSTRIES, SAMPLE_PROPERTIES } from "../src/lib/portal/sample";

const godown = (slug: string) => SAMPLE_PROPERTIES.find((p) => p.slug === slug)!;
const industry = (key: string) => SAMPLE_INDUSTRIES.find((i) => i.key === key)!;

const fact = (key: string, value: Fact["value"], label: Fact["label"] = "measured"): Fact => ({
  key,
  name: key,
  group: "structure",
  headlineLabel: null,
  display: String(value),
  value,
  label,
  method: null,
  source: null,
  checkedOn: null,
  sortOrder: 0,
});

const oneNeed = (rule: Industry["requirements"][number]["rule"], threshold: number | null, fixable = false): Industry => ({
  key: "test",
  name: "Test",
  description: null,
  requirements: [{ specKey: "x", needText: "X", rule, threshold, fixable, fixNote: null }],
});

describe("fit check verdicts on the sample godowns", () => {
  it("A1 fits logistics, with power met only on the seller's word", () => {
    const fit = checkFit(godown("godown-a1"), industry("logistics"));
    expect(fit.verdict).toBe("fits");
    expect(fit.rows.find((r) => r.requirement.specKey === "power_supply")?.declaredOnly).toBe(true);
    expect(fit.rows.find((r) => r.requirement.specKey === "clear_height")?.declaredOnly).toBe(false);
  });

  it("A1 fits FMCG with changes: two doors where three are needed, and a door can be added", () => {
    const fit = checkFit(godown("godown-a1"), industry("fmcg"));
    expect(fit.verdict).toBe("fits_with_changes");
    expect(fit.rows.filter((r) => r.result === "fixable").map((r) => r.requirement.specKey)).toEqual(["loading_doors"]);
    expect(verdictReason(fit)).toBe("4 of 5 needs met. Can be fixed: at least 3 loading doors.");
  });

  it("A1 does not fit pharmaceuticals: no cooling, and that cannot be fixed", () => {
    const fit = checkFit(godown("godown-a1"), industry("pharma"));
    expect(fit.verdict).toBe("does_not_fit");
    expect(rowsByConcern(fit.rows)[0].requirement.specKey).toBe("temperature_control");
  });

  it("A2 does not fit light manufacturing: its floor is rated below what is needed", () => {
    expect(checkFit(godown("godown-a2"), industry("manufacturing")).verdict).toBe("does_not_fit");
  });

  it("a missing fact gives not enough data, never a fit (B1 has no temperature fact)", () => {
    const fit = checkFit(godown("godown-b1"), industry("pharma"));
    expect(fit.verdict).toBe("not_enough_data");
    expect(fit.rows.find((r) => r.requirement.specKey === "temperature_control")?.fact).toBeNull();
  });
});

describe("fit check rules", () => {
  it("never counts a fact that is not yet checked, or has no value", () => {
    expect(checkFit({ facts: [fact("x", 50, "not_yet_checked")] }, oneNeed("minimum", 10)).verdict).toBe("not_enough_data");
    expect(checkFit({ facts: [fact("x", null, "not_found")] }, oneNeed("minimum", 10)).verdict).toBe("not_enough_data");
    expect(checkFit({ facts: [] }, oneNeed("minimum", 10)).verdict).toBe("not_enough_data");
  });

  it("meets a minimum at the threshold, and misses it just below", () => {
    expect(checkFit({ facts: [fact("x", 10)] }, oneNeed("minimum", 10)).verdict).toBe("fits");
    expect(checkFit({ facts: [fact("x", 9.9)] }, oneNeed("minimum", 10)).verdict).toBe("does_not_fit");
    expect(checkFit({ facts: [fact("x", 9.9)] }, oneNeed("minimum", 10, true)).verdict).toBe("fits_with_changes");
  });

  it("meets a maximum at or under the threshold", () => {
    expect(checkFit({ facts: [fact("x", 10)] }, oneNeed("maximum", 10)).verdict).toBe("fits");
    expect(checkFit({ facts: [fact("x", 11)] }, oneNeed("maximum", 10)).verdict).toBe("does_not_fit");
  });

  it("needs a yes for a must-have", () => {
    expect(checkFit({ facts: [fact("x", true)] }, oneNeed("must_have", null)).verdict).toBe("fits");
    expect(checkFit({ facts: [fact("x", false)] }, oneNeed("must_have", null)).verdict).toBe("does_not_fit");
    expect(checkFit({ facts: [fact("x", false)] }, oneNeed("must_have", null, true)).verdict).toBe("fits_with_changes");
  });

  it("puts a failure ahead of missing data, and missing data ahead of a fixable gap", () => {
    const three: Industry = {
      key: "t",
      name: "T",
      description: null,
      requirements: [
        { specKey: "a", needText: "A", rule: "minimum", threshold: 5, fixable: true, fixNote: null },
        { specKey: "b", needText: "B", rule: "minimum", threshold: 5, fixable: false, fixNote: null },
        { specKey: "c", needText: "C", rule: "minimum", threshold: 5, fixable: false, fixNote: null },
      ],
    };
    expect(checkFit({ facts: [fact("a", 1), fact("b", 9)] }, three).verdict).toBe("not_enough_data");
    expect(checkFit({ facts: [fact("a", 1), fact("b", 1), fact("c", 9)] }, three).verdict).toBe("does_not_fit");
    expect(checkFit({ facts: [fact("a", 1), fact("b", 9), fact("c", 9)] }, three).verdict).toBe("fits_with_changes");
  });

  it("gives an industry with no needs set no verdict", () => {
    expect(checkFit({ facts: [] }, { key: "e", name: "E", description: null, requirements: [] }).verdict).toBe("not_enough_data");
  });

  it("keeps units in their own case when it lowers a need into a sentence", () => {
    const power: Industry = {
      key: "p",
      name: "P",
      description: null,
      requirements: [{ specKey: "x", needText: "Power of 150 kVA or more", rule: "minimum", threshold: 150, fixable: true, fixNote: null }],
    };
    expect(verdictReason(checkFit({ facts: [fact("x", 100)] }, power))).toBe("0 of 1 needs met. Can be fixed: power of 150 kVA or more.");
  });

  it("writes a WhatsApp message naming the industry and what to quote for", () => {
    const fit = checkFit(godown("godown-a1"), industry("fmcg"));
    expect(fitWhatsappText("Realogic Properties", godown("godown-a1"), fit)).toBe(
      "Hello Realogic Properties, I'm interested in Godown A1 (ref SAMPLE-A1) for FMCG distribution. Could you quote for: at least 3 loading doors?",
    );
  });
});
