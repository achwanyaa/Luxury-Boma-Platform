"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

// A free OpenStreetMap map that shows each property's area as a circle about
// a kilometre wide, never its exact spot: the address is shared at the
// viewing. Coordinates arrive already rounded on the server. Leaflet loads
// only in the browser, when the map is on screen.

export type MapPoint = { lat: number; lng: number; label: string; href?: string };

/** Radius of the area circle, in metres. */
const AREA_RADIUS = 700;

export function AreaMap({ points, className = "" }: { points: MapPoint[]; className?: string }) {
  const holder = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = holder.current;
    if (!element || points.length === 0) return;
    let map: import("leaflet").Map | null = null;
    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || !element) return;
      // A view must exist before any circle is added.
      map = L.map(element, { scrollWheelZoom: false, attributionControl: true }).setView([points[0].lat, points[0].lng], 13);
      const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 17,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      }).addTo(map);
      // Darkened to sit on the night ground; place names stay readable.
      const layer = tiles.getContainer();
      if (layer) layer.style.filter = "invert(1) hue-rotate(185deg) brightness(0.95) contrast(0.85) saturate(0.6)";

      const circles = points.map((p) => {
        const circle = L.circle([p.lat, p.lng], {
          radius: AREA_RADIUS,
          color: "#7fb4f5",
          weight: 2,
          fillColor: "#7fb4f5",
          fillOpacity: 0.25,
        }).addTo(map!);
        const label = document.createElement("span");
        label.textContent = p.label;
        if (p.href) {
          const link = document.createElement("a");
          link.href = p.href;
          link.append(label);
          circle.bindPopup(link);
        } else {
          circle.bindTooltip(label, { permanent: points.length === 1, direction: "top" });
        }
        return circle;
      });

      const bounds = L.featureGroup(circles).getBounds();
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 13 });
    });

    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [points]);

  return (
    <div
      ref={holder}
      role="region"
      aria-label={points.length === 1 ? `Map of the area around ${points[0].label}` : "Map of the areas of these listings"}
      className={`isolate z-0 bg-night-raised ${className}`}
    />
  );
}
