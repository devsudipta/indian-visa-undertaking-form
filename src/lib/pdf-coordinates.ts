import { z } from "zod";
export const overlayKeys = [
  "introName",
  "fullName",
  "passport",
  "nationality",
  "dob",
  "address",
  "purpose",
  "returnCountry",
  "placeDate",
] as const;
export const boxSchema = z
  .object({
    x: z.number().min(0).max(612),
    y: z.number().min(0).max(792),
    width: z.number().positive().max(612),
    height: z.number().min(9).max(792),
    fontSize: z.number().min(9).max(16),
  })
  .refine(
    (b) => b.x + b.width <= 612 && b.y + b.height <= 792,
    "Box must fit the page.",
  );
export const mappingSchema = z.object({
  verified: z.literal(true),
  templateSha256: z.string().regex(/^[a-f0-9]{64}$/),
  boxes: z.object(
    Object.fromEntries(overlayKeys.map((k) => [k, boxSchema])) as Record<
      (typeof overlayKeys)[number],
      typeof boxSchema
    >,
  ),
});
export type Mapping = z.infer<typeof mappingSchema>;
// The bundled mapping is measured against the unchanged source PDF and tied to its hash.
