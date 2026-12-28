// Abre la página y el chatbot en esta computadora, con las mismas reglas de seguridad que en internet. No publica nada. Se cierra con Ctrl+C.
import { spawn, spawnSync } from "node:child_process";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { leerClave } from "./clave.mjs";
import { deClaude } from "./src/responder.mjs";

const aqui = fileURLToPath(new URL(".", import.meta.url)), raiz = fileURLToPath(new URL("..", import.meta.url)), out = join(raiz, "out");
const pagina = "http://localhost:3190", servicio = "http://127.0.0.1:8791";
const clave = leerClave();

if (!process.argv.includes("--sin-construir")) {
  console.log("Preparando la página...");
  const { status } = spawnSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], { cwd: raiz, stdio: "inherit", env: { ...process.env, NEXT_PUBLIC_ASISTENTE_URL: servicio } });
  if (status) process.exit(status);
}

// Encabezados de public/.htaccess. En local no hay HTTPS y el servicio está en otra dirección.
const encabezados = Object.fromEntries([...readFileSync(join(raiz, "public/.htaccess"), "utf8").matchAll(/Header always set (\S+) "([^"]*)"/g)]
  .filter(([, n]) => n !== "Strict-Transport-Security")
  .map(([, n, v]) => [n, v.replace("; upgrade-insecure-requests", "").replace("connect-src 'self'", "connect-src 'self' " + servicio)]));
const tipos = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".woff": "font/woff", ".ico": "image/x-icon", ".mp4": "video/mp4" };
const archivo = (url) => {
  let ruta;
  try { ruta = normalize(join(out, decodeURIComponent(url.split("?")[0]))); } catch { return; }
  if (ruta !== out && !ruta.startsWith(out + sep)) return;
  return [ruta, join(ruta, "index.html"), ruta + ".html"].find((r) => existsSync(r) && statSync(r).isFile());
};
const web = createServer((req, res) => {
  const encontrado = archivo(req.url), enviar = encontrado ?? join(out, "404.html");
  res.writeHead(encontrado ? 200 : 404, { ...encabezados, "Content-Type": tipos[extname(enviar)] ?? "application/octet-stream" });
  createReadStream(enviar).on("error", () => res.end()).pipe(res);
});
web.on("error", (e) => { console.error(e.code === "EADDRINUSE" ? "La página ya está abierta en " + pagina : e.message); process.exit(1); });
web.listen(3190, "localhost", () => {
  const p = spawn(process.execPath, ["node_modules/wrangler/bin/wrangler.js", "dev", "--ip", "127.0.0.1", "--port", "8791", "--show-interactive-dev-session=false", "--var", "ORIGENES:" + pagina, "--var", "POR_VISITANTE:90"],
    { cwd: aqui, stdio: "inherit", env: { ...process.env, [deClaude(clave) ? "CLAUDE_KEY" : "GROQ_KEY"]: clave, CLOUDFLARE_INCLUDE_PROCESS_ENV: "true", WRANGLER_SEND_METRICS: "false" } });
  p.on("exit", () => process.exit());
  console.log("\nLista en " + pagina + ". Deja esta ventana abierta mientras la uses.\n");
  if (process.argv.includes("--abrir")) setTimeout(() => spawn("cmd", ["/c", "start", "", pagina]), 5000);
});
