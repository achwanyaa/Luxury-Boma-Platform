// Pure rules for the leads pipeline: stages, channels and the enquiry form.
// Unit-tested; the database enforces the same limits.

export const STAGES = ["new", "contacted", "viewing_booked", "viewed", "offer", "won", "lost"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABEL: Record<Stage, string> = {
  new: "New",
  contacted: "Contacted",
  viewing_booked: "Viewing booked",
  viewed: "Viewed",
  offer: "Offer",
  won: "Won",
  lost: "Lost",
};

/** The stages still being worked, in order. Won and lost are closed. */
export const OPEN_STAGES: Stage[] = ["new", "contacted", "viewing_booked", "viewed", "offer"];

export const CHANNELS = ["whatsapp", "call", "email", "walk_in", "other"] as const;
export type Channel = (typeof CHANNELS)[number];
export const CHANNEL_LABEL: Record<Channel, string> = {
  whatsapp: "WhatsApp",
  call: "Call",
  email: "Email",
  walk_in: "Walk-in",
  other: "Other",
};

export const ENQUIRY_FIELDS = [
  "id",
  "client_id",
  "property_id",
  "name",
  "contact",
  "channel",
  "interest",
  "stage",
  "next_step",
  "next_step_on",
  "notes",
  "lost_reason",
] as const;
export type EnquiryField = (typeof ENQUIRY_FIELDS)[number];
export type EnquiryInput = Record<EnquiryField, string>;
export type EnquiryErrors = Partial<Record<EnquiryField, string>>;

export type EnquiryValues = {
  client_id: string;
  property_id: string | null;
  name: string;
  contact: string | null;
  channel: Channel;
  interest: string | null;
  stage: Stage;
  next_step: string | null;
  next_step_on: string | null;
  notes: string | null;
  lost_reason: string | null;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LIMITS: Partial<Record<EnquiryField, number>> = {
  name: 120,
  contact: 120,
  interest: 500,
  next_step: 200,
  notes: 4000,
  lost_reason: 200,
};

export function readEnquiryForm(form: { get(name: string): unknown }): EnquiryInput {
  return Object.fromEntries(
    ENQUIRY_FIELDS.map((f) => {
      const raw = form.get(f);
      return [f, typeof raw === "string" ? raw.trim() : ""];
    }),
  ) as EnquiryInput;
}

export function enquiryToInput(row: Partial<Record<EnquiryField, string | null>>): EnquiryInput {
  return Object.fromEntries(ENQUIRY_FIELDS.map((f) => [f, row[f] ?? ""])) as EnquiryInput;
}

export function validateEnquiry(input: EnquiryInput): { ok: true; values: EnquiryValues } | { ok: false; errors: EnquiryErrors } {
  const errors: EnquiryErrors = {};
  if (input.id !== "" && !UUID.test(input.id)) errors.id = "This enquiry can't be found. Reload the page.";
  if (!UUID.test(input.client_id)) errors.client_id = "Choose the client.";
  if (input.property_id !== "" && !UUID.test(input.property_id)) errors.property_id = "Choose a property from the list.";
  if (input.name === "") errors.name = "Enter a name, even a first name.";
  if (!(CHANNELS as readonly string[]).includes(input.channel)) errors.channel = "Choose how they got in touch.";
  if (!(STAGES as readonly string[]).includes(input.stage)) errors.stage = "Choose a stage.";
  if (input.next_step_on !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(input.next_step_on)) errors.next_step_on = "Use a date.";
  for (const [field, limit] of Object.entries(LIMITS) as [EnquiryField, number][]) {
    if (input[field].length > limit && !errors[field]) errors[field] = `Keep it under ${limit} characters.`;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  const blank = (v: string) => (v === "" ? null : v);
  const stage = input.stage as Stage;
  return {
    ok: true,
    values: {
      client_id: input.client_id,
      property_id: blank(input.property_id),
      name: input.name,
      contact: blank(input.contact),
      channel: input.channel as Channel,
      interest: blank(input.interest),
      stage,
      next_step: blank(input.next_step),
      next_step_on: blank(input.next_step_on),
      notes: blank(input.notes),
      // A reason only means something on a lost enquiry.
      lost_reason: stage === "lost" ? blank(input.lost_reason) : null,
    },
  };
}

/** A tap-to-contact link for what was typed as contact: a Kenyan phone number, or an email. */
export function contactLink(contact: string | null, channel: string): { href: string; label: string } | null {
  if (!contact) return null;
  const text = contact.trim();
  if (/^\S+@\S+\.\S+$/.test(text)) return { href: `mailto:${text}`, label: "Email" };
  let digits = text.replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (/^0[17]\d{8}$/.test(digits)) digits = `254${digits.slice(1)}`;
  if (!/^\d{9,15}$/.test(digits)) return null;
  return channel === "call" ? { href: `tel:+${digits}`, label: "Call" } : { href: `https://wa.me/${digits}`, label: "WhatsApp" };
}

/** Whether the next step is due today or overdue; `today` is an ISO date, for testing. */
export function isDue(nextStepOn: string | null, stage: string, today: string): boolean {
  return !!nextStepOn && nextStepOn <= today && (OPEN_STAGES as string[]).includes(stage);
}
