import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** La clave está cifrada con la sesión de Windows. Solo pasa por la memoria: ni archivos, ni argumentos, ni pantalla. */
export function leerClave() {
  // La de Claude es la misma de las tiendas. Sin ella se usa la de Groq de CONCREBOX.
  const claude = join(homedir(), "novasoftware-ia", "claude.cifrada"), archivo = existsSync(claude) ? claude : join(homedir(), "concrebox-ia", "concrebox.cifrada");
  const guion = "$s=(Get-Content -Raw -LiteralPath $env:ARCHIVO_CLAVE).Trim()|ConvertTo-SecureString;[Console]::Out.Write([Net.NetworkCredential]::new('',$s).Password)";
  // Sin PSModulePath: el de PowerShell 7 impide cargar los módulos de Windows PowerShell.
  const entorno = Object.fromEntries(Object.entries(process.env).filter(([n]) => n.toLowerCase() !== "psmodulepath"));
  const clave = existsSync(archivo)
    ? (spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", guion], { encoding: "utf8", env: { ...entorno, ARCHIVO_CLAVE: archivo }, stdio: ["ignore", "pipe", "ignore"] }).stdout ?? "").trim() : "";
  if (!/^(gsk_|sk-ant-(?!admin|oat|ort))[\w-]{20,300}$/.test(clave)) throw new Error("No se pudo leer la clave. Guárdala con «PONER CLAVE DE CLAUDE» en " + join(homedir(), "novasoftware-ia"));
  return clave;
}
