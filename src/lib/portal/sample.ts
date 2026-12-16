// SAMPLE DATA FOR LOCAL DEVELOPMENT ONLY. Shown only when PORTAL_SAMPLE_LISTINGS=1
// and the build is not production (see listings.ts). Godown A1 matches
// supabase/seed.sql; A2, B1, the apartment and the house are invented to fill the grid. None of these
// figures are verified, and every page that shows them says so.

import type { Industry, Requirement } from "./fit";
import type { Fact, PortalProperty } from "./listing-model";

// Drawn placeholders, clearly marked, so the gallery can be checked without real photos.
const samplePhoto = (n: number, caption: string) => ({
  url: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><rect width="800" height="600" fill="#${["D3DCE8", "C9D4E6", "EEF1F6"][n % 3]}"/><path d="M0 600 800 0M-200 600 600 0M200 600 1000 0" stroke="#0C1B33" stroke-opacity=".08" stroke-width="40"/><text x="400" y="290" text-anchor="middle" font-family="Arial" font-size="44" font-weight="700" fill="#3B4A63">SAMPLE PHOTO ${n}</text><text x="400" y="345" text-anchor="middle" font-family="Arial" font-size="28" fill="#3B4A63">${caption}</text></svg>`,
  )}`,
  caption,
});

const SAMPLE_PHOTOS = [
  samplePhoto(1, "Front of the unit"),
  samplePhoto(2, "Main floor"),
  samplePhoto(3, "Under the mezzanine"),
  samplePhoto(4, "Stairs"),
  samplePhoto(5, "Office"),
];

const DRAWING = "Drawing A-101 rev C, Sketch3D Ltd (developer's architect)";

type Row = [key: string, display: string, value: number | boolean | null, label: Fact["label"], source?: string, method?: string];

const CATALOGUE: Record<string, { name: string; group: Fact["group"]; headline: string | null; sort: number }> = {
  plinth_area: { name: "Plinth area", group: "structure", headline: null, sort: 10 },
  bedrooms: { name: "Bedrooms", group: "structure", headline: "Bedrooms", sort: 200 },
  bathrooms: { name: "Bathrooms", group: "structure", headline: "Bathrooms", sort: 210 },
  built_up_area: { name: "Built-up area", group: "structure", headline: "Size", sort: 220 },
  land_area: { name: "Land size", group: "structure", headline: null, sort: 230 },
  parking_spaces: { name: "Parking", group: "access", headline: "Parking", sort: 240 },
  furnished: { name: "Furnishing", group: "structure", headline: null, sort: 250 },
  service_charge: { name: "Service charge", group: "legal", headline: null, sort: 260 },
  title_deed: { name: "Title deed", group: "legal", headline: null, sort: 270 },
  zoning: { name: "Zoning", group: "legal", headline: null, sort: 280 },
  floor_area: { name: "Warehouse floor area", group: "structure", headline: "Floor area", sort: 20 },
  mezzanine_area: { name: "Mezzanine office", group: "structure", headline: null, sort: 30 },
  clear_height: { name: "Clear height under truss", group: "structure", headline: "Clear height", sort: 40 },
  floor_load: { name: "Floor load", group: "structure", headline: "Floor load", sort: 50 },
  mezzanine_load: { name: "Mezzanine load", group: "structure", headline: null, sort: 60 },
  loading_doors: { name: "Loading doors", group: "access", headline: "Loading doors", sort: 70 },
  yard_area: { name: "Yard area", group: "access", headline: "Yard area", sort: 80 },
  truck_turning: { name: "Truck turning", group: "access", headline: null, sort: 90 },
  gate_width: { name: "Gate width", group: "access", headline: null, sort: 100 },
  power_supply: { name: "Power supply", group: "power", headline: "Power supply", sort: 110 },
  water_storage: { name: "Water storage", group: "power", headline: null, sort: 120 },
  temperature_control: { name: "Temperature control", group: "power", headline: null, sort: 130 },
  nema_licence: { name: "NEMA licence", group: "legal", headline: null, sort: 140 },
};

function facts(rows: Row[]): Fact[] {
  return rows.map(([key, display, value, label, source, method]) => {
    const def = CATALOGUE[key];
    return {
      key,
      name: def.name,
      group: def.group,
      headlineLabel: def.headline,
      display,
      value,
      label,
      source: source ?? (label === "measured" ? "LuxuryBoma" : null),
      method: method ?? null,
      checkedOn: label === "measured" ? "2026-10-21" : label === "from_drawings" ? "2026-10-22" : null,
      sortOrder: def.sort,
    };
  });
}

export const SAMPLE_PROPERTIES: PortalProperty[] = [
  {
    slug: "godown-a1",
    type: "godown",
    reference: "SAMPLE-A1",
    name: "Godown A1",
    areaLabel: "Mombasa Road, Nairobi",
    near: "near Syokimau",
    areaPoint: { lat: -1.38, lng: 36.93 },
    siteVisitedOn: "2026-10-21",
    publishedAt: "2026-10-25T09:00:00Z",
    offers: [
      {
        deal: "lease",
        price: null,
        currency: "KES",
        period: "total",
        priceText: "Price on request",
        availableFrom: "2027-01-01",
        availabilityText: "Available Jan 2027",
        description:
          "A warehouse with a mezzanine office, two loading doors and a yard. Suits storage, distribution and light manufacturing. Needs fit-out for temperature-controlled storage.",
      },
    ],
    facts: facts([
      ["plinth_area", "2,140 m²", 2140, "from_drawings", DRAWING],
      ["floor_area", "1,850 m²", 1850, "measured", undefined, "Laser measure, 14 points"],
      ["mezzanine_area", "220 m²", 220, "from_drawings", DRAWING],
      ["clear_height", "9.5 m", 9.5, "measured", undefined, "Laser measure, lowest of 6 bays"],
      ["floor_load", "30 kN/m²", 30, "from_drawings", "Slab design note S-201 rev A, structural engineer for Sketch3D Ltd"],
      ["mezzanine_load", "Not yet checked", null, "not_yet_checked", "Waiting for the structural engineer's note."],
      ["loading_doors", "2 doors", 2, "measured", undefined, "Tape measure. Each 4.5 × 5 m."],
      ["yard_area", "900 m²", 900, "from_drawings", DRAWING],
      ["truck_turning", "Fits a 40 ft truck", true, "indicative", undefined, "Estimated from the yard layout on A-101."],
      ["gate_width", "7.0 m", 7, "measured", undefined, "Tape measure"],
      ["power_supply", "200 kVA", 200, "declared", "Stated by Realogic by email. Not yet checked."],
      ["water_storage", "50,000 litres", 50000, "declared", "Stated by Realogic by email. Not yet checked."],
      ["temperature_control", "None", false, "measured", undefined, "No cooling plant on site"],
      ["nema_licence", "No record found", null, "not_found", "A missing record does not mean all is clear.", "NEMA public register searched"],
    ]),
    photos: SAMPLE_PHOTOS,
    floorPlans: [samplePhoto(6, "Ground floor plan")],
    video: null,
    tourUrl: null,
    sample: true,
  },
  {
    slug: "godown-a2",
    type: "godown",
    reference: "SAMPLE-A2",
    name: "Godown A2",
    areaLabel: "Mombasa Road, Nairobi",
    near: "near Syokimau",
    areaPoint: { lat: -1.39, lng: 36.93 },
    siteVisitedOn: "2026-10-21",
    publishedAt: "2026-10-26T09:00:00Z",
    offers: [
      {
        deal: "lease",
        price: 480000,
        currency: "KES",
        period: "month",
        priceText: "KES 480,000 / month",
        availableFrom: null,
        availabilityText: "Available now",
        description: "A smaller unit next to A1 with one loading door and shared yard access.",
      },
      {
        deal: "sale",
        price: 68000000,
        currency: "KES",
        period: "total",
        priceText: "KES 68,000,000",
        availableFrom: null,
        availabilityText: "Available now",
        description: "A smaller unit next to A1 with one loading door and shared yard access.",
      },
    ],
    facts: facts([
      ["floor_area", "920 m²", 920, "measured"],
      ["clear_height", "8.0 m", 8, "measured"],
      ["floor_load", "25 kN/m²", 25, "from_drawings", DRAWING],
      ["loading_doors", "1 door", 1, "measured"],
      ["yard_area", "450 m²", 450, "from_drawings", DRAWING],
      ["power_supply", "Not yet checked", null, "not_yet_checked"],
    ]),
    photos: [],
    floorPlans: [],
    video: null,
    tourUrl: null,
    sample: true,
  },
  {
    slug: "godown-b1",
    type: "godown",
    reference: "SAMPLE-B1",
    name: "Godown B1",
    areaLabel: "Athi River, Machakos",
    near: "off Namanga Road",
    areaPoint: { lat: -1.45, lng: 36.98 },
    siteVisitedOn: "2026-11-02",
    publishedAt: "2026-11-04T09:00:00Z",
    offers: [
      {
        deal: "sale",
        price: null,
        currency: "KES",
        period: "total",
        priceText: "Price on request",
        availableFrom: "2027-03-01",
        availabilityText: "Available from Mar 2027",
        description: "A large distribution godown with four loading doors and a deep yard for 40 ft trucks.",
      },
    ],
    facts: facts([
      ["floor_area", "3,200 m²", 3200, "from_drawings", DRAWING],
      ["clear_height", "11 m", 11, "from_drawings", DRAWING],
      ["floor_load", "40 kN/m²", 40, "from_drawings", DRAWING],
      ["loading_doors", "4 doors", 4, "from_drawings", DRAWING],
      ["yard_area", "1,600 m²", 1600, "from_drawings", DRAWING],
      ["power_supply", "315 kVA", 315, "declared", "Stated by Realogic. Not yet checked."],
    ]),
    photos: [],
    floorPlans: [],
    video: null,
    tourUrl: null,
    sample: true,
  },
  {
    slug: "apartment-k3",
    type: "apartment",
    reference: "SAMPLE-K3",
    name: "Two-bedroom apartment, Kilimani",
    areaLabel: "Kilimani, Nairobi",
    near: "off Argwings Kodhek Road",
    areaPoint: { lat: -1.29, lng: 36.79 },
    siteVisitedOn: "2026-11-10",
    publishedAt: "2026-11-12T09:00:00Z",
    offers: [
      {
        deal: "sale",
        price: 14500000,
        currency: "KES",
        period: "total",
        priceText: "KES 14,500,000",
        availableFrom: null,
        availabilityText: "Available now",
        description: "A bright corner apartment on the fifth floor with a lift, backup generator and borehole water.",
      },
      {
        deal: "lease",
        price: 95000,
        currency: "KES",
        period: "month",
        priceText: "KES 95,000 / month",
        availableFrom: null,
        availabilityText: "Available now",
        description: "A bright corner apartment on the fifth floor with a lift, backup generator and borehole water.",
      },
    ],
    facts: facts([
      ["bedrooms", "2 bedrooms", 2, "declared"],
      ["bathrooms", "2 bathrooms", 2, "declared"],
      ["built_up_area", "110 m²", 110, "declared"],
      ["parking_spaces", "1 space", 1, "declared"],
      ["furnished", "Unfurnished", null, "declared"],
      ["service_charge", "KES 8,000 / month", 8000, "declared"],
      ["title_deed", "Sectional title", null, "declared"],
    ]),
    photos: [samplePhoto(7, "Living room"), samplePhoto(8, "Kitchen")],
    floorPlans: [samplePhoto(9, "Apartment floor plan")],
    video: null,
    tourUrl: null,
    sample: true,
  },
  {
    slug: "house-r7",
    type: "house",
    reference: "SAMPLE-R7",
    name: "Four-bedroom house, Ruiru",
    areaLabel: "Ruiru, Kiambu",
    near: "near Kamakis",
    areaPoint: { lat: -1.15, lng: 36.96 },
    siteVisitedOn: "2026-11-15",
    publishedAt: "2026-11-16T09:00:00Z",
    offers: [
      {
        deal: "sale",
        price: 28000000,
        currency: "KES",
        period: "total",
        priceText: "KES 28,000,000",
        availableFrom: null,
        availabilityText: "Available now",
        description: "A standalone house in a gated community, with a garden, a DSQ and space for three cars.",
      },
    ],
    facts: facts([
      ["bedrooms", "4 bedrooms", 4, "declared"],
      ["bathrooms", "3 bathrooms", 3, "declared"],
      ["built_up_area", "260 m²", 260, "declared"],
      ["land_area", "1/8 acre", null, "declared"],
      ["parking_spaces", "3 spaces", 3, "declared"],
      ["title_deed", "Freehold title", null, "declared"],
      ["zoning", "Residential", null, "declared"],
    ]),
    photos: [],
    floorPlans: [],
    video: null,
    tourUrl: null,
    sample: true,
  },
];

// SAMPLE fit-check industries, copied from supabase/seed.sql (the prototype's
// thresholds, not verified). Shown only with the sample godowns above, in
// development, when the database has no industries of its own.
const POWER_FIX = "Realogic can arrange a power upgrade. Ask for a quote.";
const DOOR_FIX = "Realogic can add a loading door. Ask for a quote.";

const need = (
  specKey: string,
  needText: string,
  rule: Requirement["rule"],
  threshold: number | null,
  fixNote: string | null = null,
): Requirement => ({ specKey, needText, rule, threshold, fixable: fixNote !== null, fixNote });

export const SAMPLE_INDUSTRIES: Industry[] = [
  {
    key: "logistics",
    name: "Logistics and warehousing",
    description: "Storage and onward delivery, lots of truck movements",
    requirements: [
      need("floor_area", "Floor area of 1,000 m² or more", "minimum", 1000),
      need("clear_height", "Clear height of 8 m or more", "minimum", 8),
      need("power_supply", "Power of 100 kVA or more", "minimum", 100, POWER_FIX),
      need("loading_doors", "At least 2 loading doors", "minimum", 2, DOOR_FIX),
      need("truck_turning", "Room for a 40 ft truck to turn", "must_have", null),
    ],
  },
  {
    key: "fmcg",
    name: "FMCG distribution",
    description: "Fast-moving goods, high racking, many daily dispatches",
    requirements: [
      need("floor_area", "Floor area of 1,500 m² or more", "minimum", 1500),
      need("clear_height", "Clear height of 8 m or more", "minimum", 8),
      need("floor_load", "Floor load of 25 kN/m² or more", "minimum", 25),
      need("power_supply", "Power of 150 kVA or more", "minimum", 150, POWER_FIX),
      need("loading_doors", "At least 3 loading doors", "minimum", 3, DOOR_FIX),
    ],
  },
  {
    key: "manufacturing",
    name: "Light manufacturing",
    description: "Machinery, workshops and assembly lines",
    requirements: [
      need("floor_area", "Floor area of 800 m² or more", "minimum", 800),
      need("clear_height", "Clear height of 6 m or more", "minimum", 6),
      need("floor_load", "Floor load of 30 kN/m² or more", "minimum", 30),
      need("power_supply", "Power of 150 kVA or more", "minimum", 150, POWER_FIX),
      need("loading_doors", "At least 1 loading door", "minimum", 1, DOOR_FIX),
    ],
  },
  {
    key: "pharma",
    name: "Pharmaceuticals",
    description: "Medicines storage with controlled temperature",
    requirements: [
      need("floor_area", "Floor area of 800 m² or more", "minimum", 800),
      need("temperature_control", "Temperature-controlled storage", "must_have", null),
      need("power_supply", "Power of 200 kVA or more", "minimum", 200, POWER_FIX),
      need("clear_height", "Clear height of 6 m or more", "minimum", 6),
    ],
  },
];
