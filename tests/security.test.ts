import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { secureHtml } from "../scripts/secure-export.mjs";

test("production HTML policy approves exact bootstrap scripts without unsafe-inline", () => {
  const script = 'window.example = "trusted";';
  const input = `<!doctype html><html><head><script>${script}</script><script src="/app.js"></script></head><body></body></html>`;
  const secured = secureHtml(input);
  const policy =
    /<meta http-equiv="Content-Security-Policy" content="([^"]+)">/.exec(
      secured,
    )?.[1];
  assert.ok(policy);
  assert.ok(
    policy.includes(
      `'sha256-${createHash("sha256").update(script).digest("base64")}'`,
    ),
  );
  assert.ok(!policy.includes("unsafe-inline"));
  assert.ok(
    secured.indexOf("Content-Security-Policy") < secured.indexOf("<script>"),
  );
  assert.ok(policy.includes("script-src-attr 'none'"));
});
test("deployment headers deny framing, unsafe embedding and unnecessary permissions", async () => {
  const config = JSON.parse(await readFile("vercel.json", "utf8"));
  const headers = Object.fromEntries(
    config.headers[0].headers.map((h: { key: string; value: string }) => [
      h.key.toLowerCase(),
      h.value,
    ]),
  );
  assert.equal(headers["x-frame-options"], "DENY");
  assert.equal(headers["x-content-type-options"], "nosniff");
  assert.equal(headers["referrer-policy"], "no-referrer");
  assert.equal(headers["cross-origin-resource-policy"], "same-origin");
  assert.equal(headers["cross-origin-opener-policy"], "same-origin");
  assert.ok(String(headers["strict-transport-security"]).includes("31536000"));
  for (const rule of [
    "frame-ancestors 'none'",
    "form-action 'none'",
    "object-src 'none'",
    "connect-src 'self'",
  ])
    assert.ok(String(headers["content-security-policy"]).includes(rule));
  assert.ok(String(headers["permissions-policy"]).includes("camera=()"));
});
