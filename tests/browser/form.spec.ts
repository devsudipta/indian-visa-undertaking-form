import { test, expect } from "@playwright/test";
test("desktop form, privacy, reset and original template", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url() + (r.postData() || "")));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Prepare your visa undertaking." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Download PDF", exact: true }).first(),
  ).toBeDisabled();
  await page
    .getByLabel("Full name", { exact: false })
    .fill("TEST_PRIVATE_SARA");
  await page.getByLabel("Passport number").fill("AB1234");
  await page.getByLabel("Nationality", { exact: false }).fill("Bangladeshi");
  await page.getByLabel("Date of birth").fill("1998-02-20");
  await page.getByLabel("Address in Bangladesh").fill("TEST_PRIVATE_ADDRESS");
  await page.getByLabel("Place of signing").fill("Dhaka");
  await page.getByLabel("Date of signing").fill("2026-12-12");
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "100",
  );
  await expect(
    page.getByRole("button", { name: "Download PDF", exact: true }).first(),
  ).toBeEnabled();
  await page.getByLabel("Purpose of visit").selectOption("Other");
  await expect(page.getByLabel("Custom purpose")).toBeVisible();
  await page.getByLabel("Custom purpose").fill("Research");
  await page.getByRole("button", { name: "Use dark theme" }).click();
  await expect(page.locator(".app")).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Use light theme" }).click();
  expect(requests.some((r) => r.includes("TEST_PRIVATE"))).toBeFalsy();
  expect(
    await page.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
      cookies: document.cookie,
    })),
  ).toEqual({ local: 0, session: 0, cookies: "" });
  await expect(page.locator('canvas[data-rendered="true"]')).toBeVisible({
    timeout: 30000,
  });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: "test-results/desktop.png", fullPage: true });
  await page.getByRole("button", { name: "Reset form", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Keep editing" }).click();
  await expect(page.getByLabel("Full name", { exact: false })).toHaveValue(
    "TEST_PRIVATE_SARA",
  );
  await page.getByRole("button", { name: "Reset form", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Reset form", exact: true })
    .click();
  await expect(page.getByLabel("Full name", { exact: false })).toHaveValue("");
  await page
    .getByLabel("Full name", { exact: false })
    .fill("TEST_PRIVATE_RELOAD");
  await page.reload();
  await expect(page.getByLabel("Full name", { exact: false })).toHaveValue("");
});
test("mobile tabs and touch layout", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByLabel("Full name", { exact: false })).toBeVisible();
  await page
    .getByRole("button", { name: "Document preview", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Live document preview" }),
  ).toBeVisible();
  await expect(page.getByLabel("Full name", { exact: false })).toBeHidden();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await expect(page.locator('canvas[data-rendered="true"]')).toBeVisible({
    timeout: 30000,
  });
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
  await page
    .getByRole("button", { name: "Applicant form", exact: true })
    .click();
  await expect(page.getByLabel("Full name", { exact: false })).toBeVisible();
});

test("paired fields stay aligned without page overflow across screen sizes", async ({
  page,
}) => {
  for (const width of [320, 360, 390, 768, 820, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByLabel("Full name", { exact: false })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      `No page overflow at ${width}px`,
    ).toBeTruthy();
    const name = await page.locator("#fullName").boundingBox();
    const passport = await page.locator("#passport").boundingBox();
    if (width >= 360)
      expect(
        Math.abs(name!.y - passport!.y),
        `Paired name/passport at ${width}px`,
      ).toBeLessThan(2);
    else expect(passport!.y).toBeGreaterThan(name!.y);
    for (const id of [
      "fullName",
      "passport",
      "nationality",
      "dob",
      "address",
      "returnCountry",
      "place",
      "signingDate",
    ])
      expect(
        (await page.locator("#" + id).boundingBox())!.width,
      ).toBeGreaterThan(95);
    if ([390, 820, 1440].includes(width))
      await page.screenshot({
        path: `test-results/layout-${width}.png`,
        fullPage: true,
      });
  }
});
