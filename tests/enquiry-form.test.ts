import { describe, expect, it } from "vitest";
import { contactLink, enquiryToInput, isDue, readEnquiryForm, validateEnquiry } from "../src/lib/console/enquiry-form";

const CLIENT = "8342d565-ad5d-42e6-8795-d48e669ebcd6";
const base = (change: Record<string, string> = {}) => ({
  ...enquiryToInput({ client_id: CLIENT, name: "Wanjiku", channel: "whatsapp", stage: "new" }),
  ...change,
});

describe("enquiry form", () => {
  it("accepts a name and how they got in touch, and turns blanks into nulls", () => {
    const result = validateEnquiry(base());
    expect(result).toEqual({
      ok: true,
      values: expect.objectContaining({ name: "Wanjiku", contact: null, property_id: null, stage: "new" }),
    });
  });

  it("names what's missing or wrong", () => {
    const result = validateEnquiry(base({ name: "", channel: "fax", stage: "maybe", next_step_on: "soon", property_id: "x" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["channel", "name", "next_step_on", "property_id", "stage"]);
  });

  it("keeps a lost reason only on a lost enquiry", () => {
    const open = validateEnquiry(base({ stage: "offer", lost_reason: "Too far" }));
    expect(open.ok && open.values.lost_reason).toBeNull();
    const lost = validateEnquiry(base({ stage: "lost", lost_reason: "Too far" }));
    expect(lost.ok && lost.values.lost_reason).toBe("Too far");
  });

  it("refuses notes that are too long", () => {
    const result = validateEnquiry(base({ notes: "x".repeat(4001) }));
    expect(result.ok).toBe(false);
  });

  it("reads and trims the form", () => {
    const form = new FormData();
    form.set("name", "  Otieno ");
    expect(readEnquiryForm(form).name).toBe("Otieno");
  });
});

describe("contact links", () => {
  it("turns a Kenyan number into WhatsApp or a call, and an address into email", () => {
    expect(contactLink("0711 000 000", "whatsapp")).toEqual({ href: "https://wa.me/254711000000", label: "WhatsApp" });
    expect(contactLink("+254 711 000 000", "call")).toEqual({ href: "tel:+254711000000", label: "Call" });
    expect(contactLink("a@b.co", "whatsapp")).toEqual({ href: "mailto:a@b.co", label: "Email" });
    expect(contactLink("ask at gate", "other")).toBeNull();
    expect(contactLink(null, "call")).toBeNull();
  });

  it("flags a next step that is due, only while the enquiry is open", () => {
    expect(isDue("2026-12-17", "contacted", "2026-12-17")).toBe(true);
    expect(isDue("2026-12-18", "contacted", "2026-12-17")).toBe(false);
    expect(isDue("2026-12-01", "won", "2026-12-17")).toBe(false);
    expect(isDue(null, "new", "2026-12-17")).toBe(false);
  });
});
