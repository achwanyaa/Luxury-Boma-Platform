import Form from "next/form";
import Link from "next/link";
import {
  BEDROOM_CHOICES,
  filtersToQuery,
  PROPERTY_TYPES,
  SIZE_BANDS,
  SORTS,
  TYPE_LABEL,
  type ListingFilters as Filters,
} from "@/lib/portal/listing-model";
import { AutoSubmit } from "./AutoSubmit";

// The search bar on /properties. A plain GET form, so it works before any
// JavaScript loads; AutoSubmit applies a change as soon as it is picked.

const selectClass =
  "min-h-12 w-full rounded-[2px] border border-night-control bg-night-raised px-3 text-[15px] font-semibold text-white normal-case tracking-normal focus:border-sky focus:outline-2 focus:outline-sky/30";

export function ListingFilters({
  filters,
  locations,
  industries = [],
}: {
  filters: Filters;
  locations: string[];
  /** Fit-check industries; the "For use as" choice appears only when there are some. */
  industries?: { key: string; name: string }[];
}) {
  const hrefWith = (change: Partial<Filters>) => `/properties${filtersToQuery({ ...filters, ...change })}`;

  const dealTab = (deal: Filters["deal"], label: string) => {
    const active = filters.deal === deal;
    return (
      <Link
        href={hrefWith({ deal })}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-12 flex-1 items-center justify-center px-5 text-[15px] font-bold sm:flex-none ${
          active ? "bg-sky text-night" : "bg-night-raised text-white hover:text-sky"
        }`}
      >
        {label}
      </Link>
    );
  };

  const typeTab = (type: Filters["type"]) => {
    const active = filters.type === type;
    // Bedrooms mean nothing for a godown, and a godown's use means nothing for a home.
    const change: Partial<Filters> =
      type === "godown" || type === null ? { type, beds: null } : { type, use: null };
    return (
      <Link
        key={type ?? "all"}
        href={hrefWith(change)}
        aria-current={active ? "page" : undefined}
        className={`flex min-h-11 shrink-0 items-center border-b-2 px-1 text-[17px] font-bold whitespace-nowrap ${
          active ? "border-sky text-white" : "border-transparent text-night-muted hover:text-white"
        }`}
      >
        {type ? TYPE_LABEL[type].many : "Everything"}
      </Link>
    );
  };

  const homes = filters.type === "apartment" || filters.type === "house";

  return (
    <Form action="/properties" className="flex flex-col gap-4">
      <AutoSubmit />
      <div className="-mx-5 flex gap-6 overflow-x-auto px-5 sm:mx-0 sm:px-0" role="group" aria-label="Property type">
        {[null, ...PROPERTY_TYPES].map(typeTab)}
      </div>
      <div className="flex overflow-hidden rounded-[2px] border border-night-control sm:w-fit" role="group" aria-label="Deal">
        {dealTab(null, "Buy or rent")}
        {dealTab("lease", "To let")}
        {dealTab("sale", "For sale")}
      </div>
      {filters.type && <input type="hidden" name="type" value={filters.type} />}
      {filters.deal && <input type="hidden" name="deal" value={filters.deal} />}
      {/* The area is picked with the chips below. */}
      {filters.location && <input type="hidden" name="location" value={filters.location} />}

      <div className="grid grid-cols-2 gap-2.5 md:flex md:flex-wrap md:items-end">
        {homes && (
          <label className="flex flex-col gap-1 text-[11px] font-semibold tracking-[1.4px] text-night-muted uppercase md:w-[200px]">
            Bedrooms
            <select name="beds" defaultValue={filters.beds ?? ""} className={selectClass}>
              <option value="">Any</option>
              {BEDROOM_CHOICES.map((b) => (
                <option key={b.key} value={b.key}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex flex-col gap-1 text-[11px] font-semibold tracking-[1.4px] text-night-muted uppercase md:w-[220px]">
          Size
          <select name="size" defaultValue={filters.size ?? ""} className={selectClass}>
            <option value="">Any size</option>
            {SIZE_BANDS.map((b) => (
              <option key={b.key} value={b.key}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-[11px] font-semibold tracking-[1.4px] text-night-muted uppercase md:w-[220px]">
          Sort
          <select name="sort" defaultValue={filters.sort} className={selectClass}>
            {SORTS.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        {industries.length > 0 && !homes && (
          <label className="col-span-2 flex flex-col gap-1 text-[11px] font-semibold tracking-[1.4px] text-sky uppercase md:w-[260px]">
            Godown for use as
            <select name="use" defaultValue={filters.use ?? ""} className={`${selectClass} border-sky`}>
              <option value="">Any use</option>
              {industries.map((i) => (
                <option key={i.key} value={i.key}>
                  {i.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          type="submit"
          // Changes apply on their own once JavaScript has loaded; the button is the fallback.
          className="col-span-2 min-h-12 self-end rounded-[2px] bg-sky px-6 text-[15px] font-bold text-night hover:bg-sky-hover md:w-fit"
        >
          Search
        </button>
      </div>

      {locations.length > 1 && (
        // One-tap areas, the quickest way to narrow a search on a phone.
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" aria-label="Areas">
          {[null, ...locations].map((location) => {
            const active = filters.location === location;
            return (
              <Link
                key={location ?? "all"}
                href={hrefWith({ location })}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 shrink-0 items-center rounded-full border px-3.5 text-sm font-semibold whitespace-nowrap ${
                  active ? "border-sky bg-sky text-night" : "border-night-control text-night-soft hover:border-sky hover:text-sky"
                }`}
              >
                {location ?? "All areas"}
              </Link>
            );
          })}
        </div>
      )}
    </Form>
  );
}
