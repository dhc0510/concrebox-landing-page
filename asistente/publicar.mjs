// Publica el servicio del chatbot en Cloudflare y conecta la página. Se puede repetir para actualizar la información o la clave.
// No sube la página: eso ocurre al llevar los cambios a main.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { leerClave } from "./clave.mjs";
import { deClaude } from "./src/responder.mjs";

const cwd = fileURLToPath(new URL(".", import.meta.url)), temporal = mkdtempSync(join(tmpdir(), "concrebox-")), salida = join(temporal, "salida.ndjson");
const wrangler = (args, input) => spawnSync(process.execPath, ["node_modules/wrangler/bin/wrangler.js", ...args], {
  cwd, input, stdio: [input === undefined ? "inherit" : "pipe", "inherit", "inherit"],
  env: { ...process.env, WRANGLER_SEND_METRICS: "false", WRANGLER_OUTPUT_FILE_PATH: salida },
}).status === 0;
const exigir = (ok, mensaje) => { if (!ok) throw new Error(mensaje); };
const cambiar = (ruta, viejo, nuevo) => {
  const archivo = new URL(ruta, import.meta.url), texto = readFileSync(archivo, "utf8");
  exigir(viejo.test(texto), "No se encontró dónde escribir la dirección en " + ruta);
  writeFileSync(archivo, texto.replace(viejo, nuevo));
};

try {
  const clave = leerClave();
  if (!wrangler(["whoami", "--json"])) exigir(wrangler(["login"]), "No se inició sesión en Cloudflare.");
  exigir(wrangler(["deploy"]), "Cloudflare no aceptó la publicación.");
  const url = readFileSync(salida, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((e) => e.type === "deploy").flatMap((e) => e.targets ?? [])
    .map((t) => (t.startsWith("https://") ? t : "https://" + t).replace(/\/$/, "")).find((t) => /^https:\/\/[\w.-]+\.workers\.dev$/.test(t));
  exigir(url, "Se publicó, pero Cloudflare no devolvió la dirección. Vuelve a ejecutar el comando.");
  exigir(wrangler(["secret", "put", deClaude(clave) ? "CLAUDE_KEY" : "GROQ_KEY"], clave), "No se pudo guardar la clave. Vuelve a ejecutar el comando.");
  cambiar("../data/asistente.ts", /const publicada = "[^"]*";/, `const publicada = "${url}";`);
  cambiar("../public/.htaccess", /connect-src 'self'[^;]*/, `connect-src 'self' ${url}`);
  console.log("\nListo: " + url + "\nLa página quedó conectada en esta carpeta. Falta subirla.");
} catch (e) {
  console.error("\n" + e.message);
  process.exitCode = 1;
} finally {
  rmSync(temporal, { recursive: true, force: true });
}
