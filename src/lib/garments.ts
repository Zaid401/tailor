/**
 * Garment catalogue: which measurements a tailor takes for each garment.
 *
 * Field keys are stored in the database alongside a label snapshot, so a label
 * can be reworded later without breaking historical records.
 */

export const GARMENT_TYPES = [
  "shirt",
  "formal_shirt",
  "casual_shirt",
  "trouser",
  "jeans",
  "blazer",
  "waistcoat",
  "kurta",
  "sherwani",
  "custom",
] as const;

export type GarmentType = (typeof GARMENT_TYPES)[number];

export type MeasurementUnit = "in" | "cm";

export type FieldGroup = "length" | "body" | "arm" | "leg";

export interface MeasurementField {
  key: string;
  label: string;
  group: FieldGroup;
  hint?: string;
}

export interface GarmentDefinition {
  type: GarmentType;
  label: string;
  /** Garments in the same family share fields, so measurements can be reused between them. */
  family: "shirt" | "trouser" | "blazer" | "waistcoat" | "kurta" | "sherwani" | "custom";
  fields: MeasurementField[];
}

export const FIELD_GROUP_LABELS: Record<FieldGroup, string> = {
  length: "Lengths",
  body: "Body",
  arm: "Arms, neck & collar",
  leg: "Legs & rise",
};

const SHIRT_FIELDS: MeasurementField[] = [
  { key: "shirt_length", label: "Shirt Length", group: "length" },
  { key: "front_length", label: "Front Length", group: "length" },
  { key: "back_length", label: "Back Length", group: "length" },
  { key: "sleeve_length", label: "Sleeve Length", group: "length" },
  { key: "chest", label: "Chest", group: "body" },
  { key: "waist", label: "Waist", group: "body" },
  { key: "hip", label: "Hip", group: "body" },
  { key: "shoulder", label: "Shoulder", group: "body" },
  { key: "yoke", label: "Yoke", group: "body" },
  { key: "collar", label: "Collar", group: "arm" },
  { key: "armhole", label: "Armhole", group: "arm" },
  { key: "bicep", label: "Bicep", group: "arm" },
  { key: "cuff", label: "Cuff", group: "arm" },
];

const TROUSER_FIELDS: MeasurementField[] = [
  { key: "full_length", label: "Full Length", group: "length" },
  { key: "inseam", label: "Inseam", group: "length" },
  { key: "outseam", label: "Outseam", group: "length" },
  { key: "waist", label: "Waist", group: "body" },
  { key: "hip", label: "Hip", group: "body" },
  { key: "crotch", label: "Crotch", group: "body" },
  { key: "thigh", label: "Thigh", group: "leg" },
  { key: "knee", label: "Knee", group: "leg" },
  { key: "bottom", label: "Bottom / Leg Opening", group: "leg" },
  { key: "front_rise", label: "Front Rise", group: "leg" },
  { key: "back_rise", label: "Back Rise", group: "leg" },
];

const BLAZER_FIELDS: MeasurementField[] = [
  { key: "coat_length", label: "Coat Length", group: "length" },
  { key: "front_length", label: "Front Length", group: "length" },
  { key: "sleeve_length", label: "Sleeve Length", group: "length" },
  { key: "chest", label: "Chest", group: "body" },
  { key: "waist", label: "Waist", group: "body" },
  { key: "hip", label: "Hip", group: "body" },
  { key: "shoulder", label: "Shoulder", group: "body" },
  { key: "back_width", label: "Back Width", group: "body" },
  { key: "neck", label: "Neck", group: "arm" },
  { key: "armhole", label: "Armhole", group: "arm" },
  { key: "bicep", label: "Bicep", group: "arm" },
  { key: "lapel_width", label: "Lapel Width", group: "arm" },
];

const WAISTCOAT_FIELDS: MeasurementField[] = [
  { key: "length", label: "Length", group: "length" },
  { key: "chest", label: "Chest", group: "body" },
  { key: "waist", label: "Waist", group: "body" },
  { key: "shoulder", label: "Shoulder", group: "body" },
  { key: "front_width", label: "Front Width", group: "body" },
  { key: "neck", label: "Neck", group: "arm" },
  { key: "armhole", label: "Armhole", group: "arm" },
];

const KURTA_FIELDS: MeasurementField[] = [
  { key: "kurta_length", label: "Kurta Length", group: "length" },
  { key: "sleeve_length", label: "Sleeve Length", group: "length" },
  { key: "side_slit_length", label: "Side Slit Length", group: "length" },
  { key: "chest", label: "Chest", group: "body" },
  { key: "waist", label: "Waist", group: "body" },
  { key: "hip", label: "Hip", group: "body" },
  { key: "shoulder", label: "Shoulder", group: "body" },
  { key: "neck", label: "Neck", group: "arm" },
  { key: "armhole", label: "Armhole", group: "arm" },
  { key: "cuff", label: "Cuff", group: "arm" },
];

const SHERWANI_FIELDS: MeasurementField[] = [
  { key: "sherwani_length", label: "Sherwani Length", group: "length" },
  { key: "back_length", label: "Back Length", group: "length" },
  { key: "sleeve_length", label: "Sleeve Length", group: "length" },
  { key: "front_opening", label: "Front Opening", group: "length" },
  { key: "chest", label: "Chest", group: "body" },
  { key: "waist", label: "Waist", group: "body" },
  { key: "hip", label: "Hip", group: "body" },
  { key: "shoulder", label: "Shoulder", group: "body" },
  { key: "neck", label: "Neck", group: "arm" },
  { key: "armhole", label: "Armhole", group: "arm" },
  { key: "bicep", label: "Bicep", group: "arm" },
  { key: "cuff", label: "Cuff", group: "arm" },
];

export const GARMENTS: Record<GarmentType, GarmentDefinition> = {
  shirt: { type: "shirt", label: "Shirt", family: "shirt", fields: SHIRT_FIELDS },
  formal_shirt: { type: "formal_shirt", label: "Formal Shirt", family: "shirt", fields: SHIRT_FIELDS },
  casual_shirt: { type: "casual_shirt", label: "Casual Shirt", family: "shirt", fields: SHIRT_FIELDS },
  trouser: { type: "trouser", label: "Trouser / Pant", family: "trouser", fields: TROUSER_FIELDS },
  jeans: { type: "jeans", label: "Jeans", family: "trouser", fields: TROUSER_FIELDS },
  blazer: { type: "blazer", label: "Blazer / Coat", family: "blazer", fields: BLAZER_FIELDS },
  waistcoat: { type: "waistcoat", label: "Waistcoat", family: "waistcoat", fields: WAISTCOAT_FIELDS },
  kurta: { type: "kurta", label: "Kurta", family: "kurta", fields: KURTA_FIELDS },
  sherwani: { type: "sherwani", label: "Sherwani", family: "sherwani", fields: SHERWANI_FIELDS },
  custom: { type: "custom", label: "Custom Garment", family: "custom", fields: [] },
};

export const GARMENT_OPTIONS = GARMENT_TYPES.map((type) => ({ value: type, label: GARMENTS[type].label }));

export function isGarmentType(value: unknown): value is GarmentType {
  return typeof value === "string" && (GARMENT_TYPES as readonly string[]).includes(value);
}

/** Display name of a garment, using the tailor's own name for custom garments. */
export function garmentLabel(type: string, customName?: string | null): string {
  if (type === "custom" && customName) return customName;
  return isGarmentType(type) ? GARMENTS[type].label : type;
}

/** Garment types whose measurements can be used for an order of `type`. */
export function compatibleGarmentTypes(type: GarmentType): GarmentType[] {
  const family = GARMENTS[type].family;
  if (family === "custom") return ["custom"];
  return GARMENT_TYPES.filter((t) => GARMENTS[t].family === family);
}

export const UNIT_LABELS: Record<MeasurementUnit, { short: string; long: string }> = {
  in: { short: "in", long: "Inches" },
  cm: { short: "cm", long: "Centimetres" },
};

/** One stored measurement value. */
export type MeasurementEntry = {
  key: string;
  label: string;
  value: number;
};

/** Narrow the JSONB column into typed entries, ignoring anything malformed. */
export function parseMeasurementEntries(json: unknown): MeasurementEntry[] {
  if (!Array.isArray(json)) return [];
  const out: MeasurementEntry[] = [];
  for (const item of json) {
    if (
      item &&
      typeof item === "object" &&
      typeof (item as Record<string, unknown>).key === "string" &&
      typeof (item as Record<string, unknown>).label === "string" &&
      typeof (item as Record<string, unknown>).value === "number"
    ) {
      const { key, label, value } = item as MeasurementEntry;
      out.push({ key, label, value });
    }
  }
  return out;
}

/** Turn a free-text field name into a stable key for custom garments. */
export function slugifyFieldKey(label: string): string {
  return (
    label
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 48) || "field"
  );
}

/** Format a measurement like a tailor writes it: 38.5, 40, 15.25 — never 38.50. */
export function formatMeasurement(value: number): string {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}
