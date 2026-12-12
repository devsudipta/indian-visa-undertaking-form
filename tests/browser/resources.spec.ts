import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("native date pickers, nationality options, footer resources and original PDF", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await page.goto("/");
  await expect(page.locator("#dob")).toHaveAttribute("type", "date");
  await expect(page.locator("#signingDate")).toHaveAttribute("type", "date");
  await expect(page.locator("#dob")).toHaveAttribute(
    "max",
    /^\d{4}-\d{2}-\d{2}$/,
  );
  await page.locator("#dob").fill("1998-02-20");
  await page.locator("#signingDate").fill("2026-12-13");
  await expect(page.locator("#dob-help")).toContainText("20/02/1998");
  await expect(page.locator("#signingDate-help")).toContainText("13/12/2026");
  await expect(page.locator("#nationality")).toHaveAttribute(
    "list",
    "nationality-list",
  );
  await expect(page.locator("#returnCountry")).toHaveAttribute(
    "list",
    "country-list",
  );
  expect(
    await page
      .locator("#nationality-list option")
      .evaluateAll((options) =>
        options.map((o) => (o as HTMLOptionElement).value),
      ),
  ).toEqual(
    expect.arrayContaining(["Bangladeshi", "Indian", "British", "American"]),
  );
  await expect(
    page.locator('#nationality-list option[value="Bangladesh"]'),
  ).toHaveCount(0);
  const footer = page.getByRole("contentinfo");
  await expect(
    footer.getByRole("link", { name: /Sudipta Roy/ }),
  ).toHaveAttribute("href", "https://sudiptaroy.dev/");
  await expect(footer).toContainText("Designed and developed by");
  for (const [name, href] of [
    [
      "Visa application",
      "https://indianvisa-bangladesh.nic.in/visa/index.html",
    ],
    ["IVAC appointment", "https://appointment.ivacbd.com/"],
    [
      "Application status",
      "https://indianvisa-bangladesh.nic.in/visa/StatusEnquiry",
    ],
  ]) {
    const link = footer.getByRole("link", { name: new RegExp(name) });
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await expect(link).toHaveAttribute("target", "_blank");
  }
  const promise = page.waitForEvent("download");
  await footer.getByRole("link", { name: "Download original PDF" }).click();
  const download = await promise;
  expect(download.suggestedFilename()).toBe(
    "Visa_Undertaking_Form_Original.pdf",
  );
  expect(await readFile((await download.path())!)).toEqual(
    await readFile("public/templates/visa-undertaking-form.pdf"),
  );
  expect(
    requests.every((url) => url.startsWith("http://127.0.0.1:4173/")),
  ).toBeTruthy();
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await page.screenshot({
    path: "test-results/dark-footer.png",
    fullPage: true,
  });
});
