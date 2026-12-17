"use client";

import { useState } from "react";
import { AreaMap, type MapPoint } from "./AreaMap";

/** "Show on map" for the listings: the map (and its tiles) load only when asked for. */
export function MapToggle({ points, missing }: { points: MapPoint[]; missing: number }) {
  const [open, setOpen] = useState(false);
  if (points.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        aria-expanded={open}
        data-track={open ? undefined : "map_open"}
        onClick={() => setOpen((o) => !o)}
        className="flex min-h-11 w-fit items-center gap-2 text-[15px] font-bold text-sky hover:text-sky-hover"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />
        </svg>
        {open ? "Hide the map" : "Show on map"}
      </button>
      {open && (
        <>
          <AreaMap points={points} className="h-[380px] w-full sm:h-[440px]" />
          <p className="text-xs text-night-muted">
            Circles show the area, not the exact spot. Tap one to open the listing.
            {missing > 0 && ` ${missing} ${missing === 1 ? "listing has" : "listings have"} no area on the map yet.`}
          </p>
        </>
      )}
    </div>
  );
}
