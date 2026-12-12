import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PDFDocument,
  StandardFonts,
  PDFRawStream,
  decodePDFRawStream,
} from "pdf-lib";
import { defaults, schema, formatDate, filename } from "../src/lib/validation";
import { generatePdf, templateHash } from "../src/lib/pdf-generator";
import {
  mappingSchema,
  overlayKeys,
  type Mapping,
} from "../src/lib/pdf-coordinates";
const valid = {
  ...defaults,
  fullName: "Sara Ahmed",
  passport: "AB1234",
  nationality: "Bangladeshi",
  dob: "1998-02-20",
  address: "12 Main Road, Dhaka",
  place: "Dhaka",
  signingDate: "2026-12-12",
};
test("required fields, countries, passport and calendar dates are validated", () => {
  assert.equal(schema.safeParse(defaults).success, false);
  assert.equal(schema.safeParse(valid).success, true);
  for (const change of [
    { passport: "A-123" },
    { dob: "2099-01-01" },
    { dob: "2025-02-30" },
    { nationality: "anything" },
    { returnCountry: "" },
    { fullName: " " },
    { signingDate: "2026-13-12" },
  ])
    assert.equal(schema.safeParse({ ...valid, ...change }).success, false);
});
test("nationality uses nationality adjectives while the return destination uses country names", () => {
  assert.equal(
    schema.safeParse({
      ...valid,
      nationality: "Bangladeshi",
      returnCountry: "Bangladesh",
    }).success,
    true,
  );
  assert.equal(
    schema.safeParse({ ...valid, nationality: "Indian" }).success,
    true,
  );
  assert.equal(
    schema.safeParse({ ...valid, nationality: "Bangladesh" }).success,
    false,
  );
  assert.equal(
    schema.safeParse({ ...valid, nationality: "India" }).success,
    false,
  );
  assert.equal(
    schema.safeParse({ ...valid, returnCountry: "Bangladeshi" }).success,
    false,
  );
});
test("custom purposes are required and text is trimmed", () => {
  assert.equal(schema.safeParse({ ...valid, purpose: "Other" }).success, false);
  assert.equal(
    schema.parse({ ...valid, purpose: "Other", customPurpose: "  Research  " })
      .customPurpose,
    "Research",
  );
  assert.equal(
    schema.parse({ ...valid, fullName: " Sara Ahmed " }).fullName,
    "Sara Ahmed",
  );
});
test("dates and filenames are safe and predictable", () => {
  assert.equal(formatDate("1998-02-20"), "20/02/1998");
  assert.equal(
    filename("../../Sara Ahmed?"),
    "Visa_Undertaking_Form_Sara_Ahmed.pdf",
  );
});
async function fixture() {
  const doc = await PDFDocument.create();
  const page = doc.addPage([612, 792]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  page.drawText("Synthetic test fixture only", {
    x: 40,
    y: 760,
    font,
    size: 12,
  });
  return doc.save();
}
test("unmapped preview preserves exact source bytes", async () => {
  const bytes = await fixture();
  assert.deepEqual((await generatePdf(bytes, valid, null)).bytes, bytes);
});
test("generation preserves one Letter page and reports overflow without truncation", async () => {
  const template = await fixture();
  const mapping = {
    verified: true,
    templateSha256: await templateHash(template),
    boxes: Object.fromEntries(
      overlayKeys.map((k, i) => [
        k,
        { x: 40, y: 700 - i * 40, width: 500, height: 30, fontSize: 12 },
      ]),
    ),
  } as Mapping;
  assert.equal(mappingSchema.safeParse(mapping).success, true);
  const result = await generatePdf(template, valid, mapping);
  assert.deepEqual(result.errors, {});
  const doc = await PDFDocument.load(result.bytes);
  assert.equal(doc.getPageCount(), 1);
  assert.deepEqual(doc.getPage(0).getSize(), { width: 612, height: 792 });
  const streams = doc.context
    .enumerateIndirectObjects()
    .flatMap(([, object]) =>
      object instanceof PDFRawStream
        ? [Buffer.from(decodePDFRawStream(object).decode()).toString("latin1")]
        : [],
    )
    .join("\n");
  const nameHex = Buffer.from(valid.fullName).toString("hex").toUpperCase();
  assert.equal(
    streams.split(`<${nameHex}>`).length - 1,
    2,
    "Both name locations contain selectable text",
  );
  assert.ok(
    streams.includes(Buffer.from("20/02/1998").toString("hex").toUpperCase()),
  );
  assert.ok(
    streams.includes(
      Buffer.from("Dhaka, 12/12/2026").toString("hex").toUpperCase(),
    ),
  );
  const overflow = await generatePdf(
    template,
    {
      ...valid,
      fullName: "Extraordinarilylongname".repeat(20),
      address: "A long address ".repeat(60),
      purpose: "Other",
      customPurpose: "Research ".repeat(80),
    },
    mapping,
  );
  for (const key of ["introName", "fullName", "address", "purpose"])
    assert.ok(overflow.errors[key]);
  await assert.rejects(
    generatePdf(template, valid, {
      ...mapping,
      templateSha256: "0".repeat(64),
    }),
  );
});
test("multi-page or incorrectly sized templates are rejected", async () => {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  await assert.rejects(generatePdf(await doc.save(), valid, null));
  doc.addPage([612, 792]);
  await assert.rejects(generatePdf(await doc.save(), valid, null));
});
