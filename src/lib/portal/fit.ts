// The fit check: does a godown meet what an industry usually needs? Pure
// rules, no database access, so they can be unit-tested and shared by the
// portal pages. The rules come from the portal prototype (HANDOFF.md
// section 10) and must never let an unchecked fact count towards a fit.

import type { Fact, PortalProperty } from "./listing-model";

export type RequirementRule = "minimum" | "maximum" | "must_have";

export type Requirement = {
  specKey: string;
  /** What the industry needs, in plain words: "Clear height of 8 m or more". */
  needText: string;
  rule: RequirementRule;
  /** For minimum and maximum; null for must_have. */
  threshold: number | null;
  /** Whether the client can close the gap with work (a power upgrade, an extra door). */
  fixable: boolean;
  fixNote: string | null;
};

export type Industry = {
  key: string;
  name: string;
  description: string | null;
  requirements: Requirement[];
};

export type RowResult = "meets" | "fixable" | "does_not_meet" | "not_enough_data";

export type FitVerdict = "fits" | "fits_with_changes" | "does_not_fit" | "not_enough_data";

export type FitRow = {
  requirement: Requirement;
  fact: Fact | null;
  result: RowResult;
  /** Meets only on the seller's word (a "declared" fact): the buyer should ask for proof. */
  declaredOnly: boolean;
};

export type FitResult = {
  industry: Industry;
  verdict: FitVerdict;
  rows: FitRow[];
};

export const VERDICT_LABEL: Record<FitVerdict, string> = {
  fits: "Fits",
  fits_with_changes: "Fits with changes",
  does_not_fit: "Does not fit",
  not_enough_data: "Not enough data",
};

export const ROW_LABEL: Record<RowResult, string> = {
  meets: "Meets",
  fixable: "Fixable",
  does_not_meet: "Doesn't meet",
  not_enough_data: "Not enough data",
};

/** Industry keys as the database allows them; anything else from the address bar is ignored. */
export const INDUSTRY_KEY = /^[a-z0-9_]{1,40}$/;

function judge(requirement: Requirement, fact: Fact | undefined): RowResult {
  // A fact nobody has checked, or one with no value, can never count.
  if (!fact || fact.value === null || fact.label === "not_yet_checked") return "not_enough_data";

  const gap: RowResult = requirement.fixable ? "fixable" : "does_not_meet";

  if (requirement.rule === "must_have") {
    if (typeof fact.value !== "boolean") return "not_enough_data";
    return fact.value ? "meets" : gap;
  }

  if (typeof fact.value !== "number" || requirement.threshold === null) return "not_enough_data";
  const ok =
    requirement.rule === "minimum" ? fact.value >= requirement.threshold : fact.value <= requirement.threshold;
  return ok ? "meets" : gap;
}

/** The order of the overall verdict matters: one failure outweighs everything else. */
function overall(rows: FitRow[]): FitVerdict {
  if (rows.length === 0) return "not_enough_data";
  if (rows.some((r) => r.result === "does_not_meet")) return "does_not_fit";
  if (rows.some((r) => r.result === "not_enough_data")) return "not_enough_data";
  if (rows.some((r) => r.result === "fixable")) return "fits_with_changes";
  return "fits";
}

export function checkFit(property: Pick<PortalProperty, "facts">, industry: Industry): FitResult {
  const rows = industry.requirements.map((requirement): FitRow => {
    const fact = property.facts.find((f) => f.key === requirement.specKey);
    const result = judge(requirement, fact);
    return {
      requirement,
      fact: fact ?? null,
      result,
      declaredOnly: result === "meets" && fact?.label === "declared",
    };
  });
  return { industry, verdict: overall(rows), rows };
}

/** Rows in the order a buyer should read them: problems first, then the rest as LuxuryBoma ordered them. */
export function rowsByConcern(rows: FitRow[]): FitRow[] {
  const rank: Record<RowResult, number> = { does_not_meet: 0, not_enough_data: 1, fixable: 2, meets: 3 };
  return rows.toSorted((a, b) => rank[a.result] - rank[b.result]);
}

/** Sorting for a results list: best fit first, keeping the list's own order within a verdict. */
export const VERDICT_RANK: Record<FitVerdict, number> = {
  fits: 0,
  fits_with_changes: 1,
  not_enough_data: 2,
  does_not_fit: 3,
};

/** "Power of 150 kVA" -> "power of 150 kVA": only the first letter, so units keep their case. */
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** A one-line reason for a verdict, for cards and list rows. */
export function verdictReason(fit: FitResult): string {
  const met = fit.rows.filter((r) => r.result === "meets").length;
  const total = fit.rows.length;
  const first = (result: RowResult) => fit.rows.find((r) => r.result === result);

  switch (fit.verdict) {
    case "does_not_fit": {
      const row = first("does_not_meet")!;
      return `${row.requirement.needText}: this godown has ${row.fact?.display ?? "none"}.`;
    }
    case "not_enough_data": {
      const row = first("not_enough_data");
      return row ? `${row.fact?.name ?? row.requirement.needText} is not checked yet.` : "No needs are set for this industry yet.";
    }
    case "fits_with_changes": {
      const gaps = fit.rows.filter((r) => r.result === "fixable").map((r) => lowerFirst(r.requirement.needText));
      return `${met} of ${total} needs met. Can be fixed: ${gaps.join("; ")}.`;
    }
    case "fits":
      return fit.rows.some((r) => r.declaredOnly)
        ? `All ${total} needs met, some on our word only.`
        : `All ${total} needs met.`;
  }
}

/** A WhatsApp message that tells the seller the buyer's industry and the gaps to quote for. */
export function fitWhatsappText(siteName: string, property: Pick<PortalProperty, "name" | "reference">, fit: FitResult): string {
  const gaps = fit.rows.filter((r) => r.result === "fixable").map((r) => lowerFirst(r.requirement.needText));
  const base = `Hello ${siteName}, I'm interested in ${property.name} (ref ${property.reference}) for ${fit.industry.name}.`;
  return gaps.length > 0 ? `${base} Could you quote for: ${gaps.join("; ")}?` : base;
}
