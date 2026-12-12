import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PDFDocument } from "pdf-lib";
import { generatePdf } from "../src/lib/pdf-generator";
import { mappingSchema } from "../src/lib/pdf-coordinates";
import { defaults } from "../src/lib/validation";

test("real template preserves source text, fills both names, dates and all allocated blanks", async () => {
  const original = new Uint8Array(
    await readFile("public/templates/visa-undertaking-form.pdf"),
  );
  const mapping = mappingSchema.parse(
    JSON.parse(await readFile("public/templates/coordinates.json", "utf8")),
  );
  const values = {
    ...defaults,
    fullName: "MOHAMMAD ABDULLAH AL MAMUN",
    passport: "AB1234567",
    nationality: "Bangladeshi",
    dob: "1992-07-14",
    address: "House 12, Road 5, Dhanmondi, Dhaka 1209",
    purpose: "Other" as const,
    customPurpose: "Business meeting and conference",
    place: "Dhaka",
    signingDate: "2026-12-13",
  };
  const result = await generatePdf(original, values, mapping);
  assert.deepEqual(result.errors, {});
  const pdf = await PDFDocument.load(result.bytes);
  assert.equal(pdf.getPageCount(), 1);
  assert.deepEqual(pdf.getPage(0).getSize(), { width: 612, height: 792 });
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  async function text(bytes: Uint8Array) {
    const task = pdfjs.getDocument({
      data: Uint8Array.from(bytes),
      useSystemFonts: true,
    });
    const doc = await task.promise;
    try {
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      return content.items.flatMap((item) => ("str" in item ? [item] : []));
    } finally {
      await task.destroy();
    }
  }
  const before = await text(original);
  const after = await text(result.bytes);
  for (const item of before)
    assert.ok(
      after.some(
        (other) =>
          other.str === item.str &&
          other.transform[4] === item.transform[4] &&
          other.transform[5] === item.transform[5],
      ),
      `Preserve source text: ${item.str}`,
    );
  assert.equal(after.filter((item) => item.str === values.fullName).length, 2);
  for (const value of [
    values.passport,
    values.nationality,
    "14/07/1992",
    values.address,
    values.customPurpose,
    "Dhaka, 13/12/2026",
  ])
    assert.ok(
      after.some((item) => item.str === value),
      value,
    );
  const signatureArea = after.filter(
    (item) => item.transform[5] > 100 && item.transform[5] < 130,
  );
  assert.deepEqual(
    signatureArea.map((item) => item.str),
    before
      .filter((item) => item.transform[5] > 100 && item.transform[5] < 130)
      .map((item) => item.str),
    "Signature area remains unchanged",
  );
  for (const change of [
    { fullName: "A VERY LONG APPLICANT NAME ".repeat(4) },
    { address: "A LONG ADDRESS ".repeat(20) },
    { place: "A VERY LONG SIGNING LOCATION ".repeat(4) },
    {
      purpose: "Other" as const,
      customPurpose: "A LONG CUSTOM PURPOSE ".repeat(10),
    },
  ])
    assert.ok(
      Object.keys(
        (await generatePdf(original, { ...values, ...change }, mapping)).errors,
      ).length > 0,
    );
});
