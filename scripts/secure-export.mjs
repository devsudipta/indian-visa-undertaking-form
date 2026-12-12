import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

// A static export cannot use per-request nonces. Approve only the exact inline
// bootstrap scripts emitted by this build, before the browser parses any script.
export function secureHtml(html) {
  const hashes = new Set();
  for (const match of html.matchAll(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
  )) {
    if (/\bsrc\s*=/i.test(match[1]) || !match[2].trim()) continue;
    const type = /\btype\s*=\s*["']([^"']*)["']/i.exec(match[1])?.[1];
    if (
      type &&
      !["text/javascript", "application/javascript", "module"].includes(type)
    )
      continue;
    hashes.add(
      `'sha256-${createHash("sha256").update(match[2]).digest("base64")}'`,
    );
  }
  const policy = `script-src 'self' ${[...hashes].sort().join(" ")}; script-src-attr 'none'; base-uri 'none'; object-src 'none'`;
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
  return html.replace(/<head>/i, `<head>${meta}`);
}
async function secureDirectory(path) {
  for (const entry of await readdir(path, { withFileTypes: true })) {
    const file = join(path, entry.name);
    if (entry.isDirectory()) await secureDirectory(file);
    else if (entry.name.endsWith(".html"))
      await writeFile(file, secureHtml(await readFile(file, "utf8")));
  }
}
if (process.argv[1]?.replaceAll("\\", "/").endsWith("/secure-export.mjs")) {
  void secureDirectory("out")
    .then(() => {
      console.log("Applied hash-based script policies to the static export.");
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
