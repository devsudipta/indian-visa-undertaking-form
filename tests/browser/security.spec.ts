import { test, expect } from "@playwright/test";

test("production policies block injected scripts while the application works", async ({
  page,
}) => {
  const response = await page.goto("/");
  expect(response?.headers()["x-frame-options"]).toBe("DENY");
  expect(response?.headers()["cross-origin-resource-policy"]).toBe(
    "same-origin",
  );
  const meta = page.locator('meta[http-equiv="Content-Security-Policy"]');
  await expect(meta).toHaveCount(1);
  await expect(meta).not.toHaveAttribute("content", /unsafe-inline/);
  await page.evaluate(() => {
    const script = document.createElement("script");
    script.textContent = "window.__injectedScriptExecuted = true";
    document.body.append(script);
    const button = document.createElement("button");
    button.setAttribute("onclick", "window.__injectedHandlerExecuted = true");
    document.body.append(button);
    button.click();
    button.remove();
  });
  expect(
    await page.evaluate(() => ({
      script: "__injectedScriptExecuted" in window,
      handler: "__injectedHandlerExecuted" in window,
    })),
  ).toEqual({ script: false, handler: false });
  await page.getByLabel("Full name", { exact: false }).fill("Security Test");
  await expect(page.getByLabel("Full name", { exact: false })).toHaveValue(
    "Security Test",
  );
  await expect(page.locator('canvas[data-rendered="true"]')).toBeVisible({
    timeout: 30000,
  });
});

test("headers and policy block external connections and frames", async ({
  page,
  request,
}) => {
  await page.goto("/");
  let requested = false;
  await page.route("https://example.com/**", (route) => {
    requested = true;
    return route.abort();
  });
  const result = await page.evaluate(async () => {
    try {
      await fetch("https://example.com/blocked");
      return false;
    } catch {
      return true;
    }
  });
  expect(result).toBeTruthy();
  expect(requested).toBeFalsy();
  const post = await request.post("/", { data: "not-applicant-information" });
  expect(post.status()).toBe(405);
});
