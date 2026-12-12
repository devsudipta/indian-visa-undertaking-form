import { z } from "zod";
import { countries } from "./countries";
import { nationalities } from "./nationalities";
export const purposes = [
  "Tourism",
  "Medical Treatment",
  "Business",
  "Conference",
  "Family Visit",
  "Education",
  "Pilgrimage",
  "Other",
] as const;
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1, "This field is required.")
    .max(
      max,
      `Use at most ${max} characters. PDF space may require a shorter value.`,
    );
const date = z
  .string()
  .refine(
    (v) =>
      /^\d{4}-\d{2}-\d{2}$/.test(v) &&
      !Number.isNaN(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v,
    "Enter a valid date.",
  );
export const schema = z
  .object({
    fullName: text(100),
    passport: text(30).regex(/^[a-zA-Z0-9]+$/, "Use letters and numbers only."),
    nationality: z
      .string()
      .refine(
        (v) => nationalities.includes(v),
        "Select a nationality from the list.",
      ),
    dob: date.refine(
      (v) => v <= today(),
      "Date of birth cannot be in the future.",
    ),
    address: text(240),
    purpose: z.enum(purposes),
    customPurpose: z.string().trim().max(100),
    returnCountry: z
      .string()
      .refine((v) => countries.includes(v), "Select a country from the list."),
    place: text(80),
    signingDate: date,
  })
  .superRefine((v, ctx) => {
    if (v.purpose === "Other" && !v.customPurpose)
      ctx.addIssue({
        code: "custom",
        path: ["customPurpose"],
        message: "Enter your purpose of visit.",
      });
  });
export type FormValues = z.infer<typeof schema>;
export const defaults: FormValues = {
  fullName: "",
  passport: "",
  nationality: "",
  dob: "",
  address: "",
  purpose: "Tourism",
  customPurpose: "",
  returnCountry: "Bangladesh",
  place: "",
  signingDate: "",
};
export const requiredKeys = [
  "fullName",
  "passport",
  "nationality",
  "dob",
  "address",
  "purpose",
  "returnCountry",
  "place",
  "signingDate",
] as const;
export function formatDate(v: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v.split("-").reverse().join("/") : "";
}
export function filename(name: string) {
  return `Visa_Undertaking_Form_${
    name
      .normalize("NFKD")
      .replace(/[^a-zA-Z0-9_-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 80) || "Applicant"
  }.pdf`;
}
