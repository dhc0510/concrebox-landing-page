#!/usr/bin/env node
// Sirve la versión compilada (`out/`) en esta computadora: node scripts/preview.mjs [puerto] [IP de esta computadora, para verla en el celular]
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { createGzip } from "node:zlib";

const root = path.resolve(import.meta.dirname, "../out");
const port = Number(process.argv[2]) || 4320;
const host = process.argv[3] || "127.0.0.1";
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".svg": "image/svg+xml",
  ".webp": "image/webp", ".avif": "image/avif", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".woff": "font/woff",
};
const info = (file) => { try { return statSync(file); } catch { return null; } };

createServer((request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, "https://local").pathname); }
  catch { response.writeHead(400).end(); return; }
  let file = path.join(root, pathname);
  if (file !== root && !file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
  if (info(file)?.isDirectory()) file = path.join(file, "index.html");
  const found = info(file)?.isFile();
  if (!found) file = path.join(root, "404.html");
  if (!info(file)) { response.writeHead(404).end("Falta compilar: npm run build"); return; }
  const type = types[path.extname(file)] ?? "application/octet-stream";
  const zip = /text|javascript|json|xml/.test(type) && /gzip/.test(request.headers["accept-encoding"] ?? "");
  response.writeHead(found ? 200 : 404, {
    "Content-Type": type,
    "Cache-Control": pathname.startsWith("/_next/static/") ? "public, max-age=31536000, immutable" : "no-cache",
    "X-Content-Type-Options": "nosniff",
    ...(zip && { "Content-Encoding": "gzip" }),
  });
  const stream = createReadStream(file);
  stream.on("error", () => response.destroy());
  (zip ? stream.pipe(createGzip()) : stream).pipe(response);
}).listen(port, host, () => console.log(`CONCREBOX en ${host}:${port}`));
