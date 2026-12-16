import type { FitRow, FitVerdict, RowResult } from "@/lib/portal/fit";
import { ROW_LABEL, VERDICT_LABEL } from "@/lib/portal/fit";

// Fit-check wording and colours. Each result also differs in its words, so
// colour is never the only signal.

/** Verdict colours that read on the dark portal ground. */
export const VERDICT_ON_NIGHT: Record<FitVerdict, string> = {
  fits: "text-night-fit",
  fits_with_changes: "text-night-amber",
  does_not_fit: "text-night-red",
  not_enough_data: "text-night-muted",
};

/** Row colours on the paper spec sheet. */
const ROW_ON_PAPER: Record<RowResult, string> = {
  meets: "text-fit-green",
  fixable: "text-[#8a5200]", // darker than fit-amber, for 4.5:1 on paper
  does_not_meet: "text-fit-red",
  not_enough_data: "text-fit-grey",
};

export function VerdictTag({ verdict, className = "" }: { verdict: FitVerdict; className?: string }) {
  return (
    <b className={`text-[13px] font-bold tracking-[0.4px] whitespace-nowrap uppercase ${VERDICT_ON_NIGHT[verdict]} ${className}`}>
      {VERDICT_LABEL[verdict]}
    </b>
  );
}

/** One need's result with the note a buyer should act on, for the paper sheet. */
export function RowResultText({ row }: { row: FitRow }) {
  const note =
    row.result === "fixable"
      ? (row.requirement.fixNote ?? "We can fix this. Ask for a quote.")
      : row.declaredOnly
        ? "Meets on our word only. Ask to see proof at your visit."
        : row.result === "not_enough_data"
          ? "Not checked yet, so it can't count."
          : null;
  return (
    <span className="flex flex-col gap-1">
      <b className={`text-[13px] font-bold tracking-[0.5px] uppercase ${ROW_ON_PAPER[row.result]}`}>{ROW_LABEL[row.result]}</b>
      {note && <span className="text-sm leading-5 text-muted">{note}</span>}
    </span>
  );
}
