// Local-only static server for production browser tests; never processes form data.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
const root = resolve("out");
const deploymentConfig = JSON.parse(await readFile("vercel.json", "utf8"));
const securityHeaders = Object.fromEntries(
  deploymentConfig.headers.flatMap((rule) =>
    rule.headers.map(({ key, value }) => [key, value]),
  ),
);
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".pdf": "application/pdf",
  ".json": "application/json",
  ".wasm": "application/wasm",
};
createServer(async (req, res) => {
  for (const [key, value] of Object.entries(securityHeaders))
    res.setHeader(key, value);
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  try {
    let path = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    if (path.endsWith("/")) path += "index.html";
    const target = resolve(root, `.${path}`);
    if (!target.startsWith(root + sep)) {
      res.writeHead(403).end();
      return;
    }
    const data = await readFile(target);
    res
      .writeHead(200, {
        "Content-Type": types[extname(target)] || "application/octet-stream",
      })
      .end(req.method === "HEAD" ? undefined : data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4173, "127.0.0.1");
