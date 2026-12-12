import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";

test("original template renders, downloads and opens print fallback", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  for (const [label, value] of [
    ["Full name", "Sara Ahmed"],
    ["Passport number", "AB1234"],
    ["Nationality", "Bangladeshi"],
    ["Date of birth", "1998-02-20"],
    ["Address in Bangladesh", "12 Main Road, Dhaka"],
    ["Place of signing", "Dhaka"],
    ["Date of signing", "2026-12-13"],
  ])
    await page.getByLabel(label, { exact: false }).fill(value);
  const button = page
    .getByRole("button", { name: "Download PDF", exact: true })
    .first();
  await expect(button).toBeEnabled();
  await expect(page.locator('canvas[data-rendered="true"]')).toBeVisible({
    timeout: 30000,
  });
  await expect(page.locator(".preview-error")).toHaveCount(0);
  const downloadPromise = page.waitForEvent("download");
  await button.click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(
    "Visa_Undertaking_Form_Sara_Ahmed.pdf",
  );
  const result = await PDFDocument.load(
    await readFile((await download.path())!),
  );
  expect(result.getPageCount()).toBe(1);
  expect(result.getPage(0).getSize()).toEqual({ width: 612, height: 792 });
  const popupPromise = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "Print document", exact: true })
    .click();
  const popup = await popupPromise;
  await expect.poll(() => popup.url()).toMatch(/^blob:/);
  await expect(page.getByRole("status")).toContainText("PDF opened");
  await popup.close();
  expect(errors).toEqual([]);
  await page.getByRole("button", { name: "Fit to width", exact: true }).click();
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  await page.getByRole("button", { name: "Fit to page", exact: true }).click();
});

test("missing template blocks export and long values show inline fit errors", async ({
  page,
}) => {
  await page.route("**/templates/visa-undertaking-form.pdf", (route) =>
    route.fulfill({ status: 404, body: "" }),
  );
  await page.goto("/");
  for (const [label, value] of [
    ["Full name", "Sara Ahmed"],
    ["Passport number", "AB1234"],
    ["Nationality", "Bangladeshi"],
    ["Date of birth", "1998-02-20"],
    ["Address in Bangladesh", "12 Main Road, Dhaka"],
    ["Place of signing", "Dhaka"],
    ["Date of signing", "2026-12-13"],
  ])
    await page.getByLabel(label, { exact: false }).fill(value);
  await expect(
    page.getByRole("button", { name: "Download PDF", exact: true }).first(),
  ).toBeDisabled();
  await page.unroute("**/templates/visa-undertaking-form.pdf");
  await page.reload();
  await page
    .getByLabel("Address in Bangladesh")
    .fill(
      "This address is far too long for the original single row. ".repeat(4),
    );
  await expect(page.locator("#address-help")).toContainText("does not fit");
});
