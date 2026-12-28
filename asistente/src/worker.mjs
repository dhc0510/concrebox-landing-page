import { DurableObject } from "cloudflare:workers";
import { catalogModels } from "../../data/catalog.ts";
import marca from "../MARCA.txt";
import extra from "../INFORMACION-EXTRA.txt";
import { conversacion, crear, Rechazo } from "./responder.mjs";

const responder = crear({ modelos: catalogModels, marca, extra }), MAXIMO = 32768;
/** Día en Panamá, que no cambia de hora. */
const hoy = () => new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);

/** Cuenta las preguntas del día. Uno solo para todo el sitio: dos preguntas a la vez no pasan el mismo límite. */
export class Contador extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS uso(dia TEXT, quien TEXT, n INTEGER, PRIMARY KEY(dia, quien))");
  }
  pedir(quien, porVisitante, porDia) {
    const sql = this.ctx.storage.sql, dia = hoy(), van = (q) => sql.exec("SELECT n FROM uso WHERE dia=? AND quien=?", dia, q).toArray()[0]?.n ?? 0;
    sql.exec("DELETE FROM uso WHERE dia<>?", dia);
    if (van(quien) >= porVisitante) return "visitante";
    if (van("*") >= porDia) return "dia";
    for (const q of [quien, "*"]) sql.exec("INSERT INTO uso VALUES(?,?,1) ON CONFLICT DO UPDATE SET n=n+1", dia, q);
    return "";
  }
}

/** La dirección no se guarda: solo una huella que cambia cada día. En IPv6 cuenta la red, no cada dirección. */
async function huella(direccion, sal) {
  const red = direccion.includes(":") ? direccion.split(":").slice(0, 4).join(":") : direccion;
  const suma = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(hoy() + sal + red));
  return Array.from(new Uint8Array(suma).slice(0, 12), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function cuerpo(peticion) {
  if (Number(peticion.headers.get("Content-Length") ?? 0) > MAXIMO) throw new Rechazo(413, "Hay demasiado texto.");
  const partes = [];
  let largo = 0;
  for await (const parte of peticion.body ?? []) {
    if ((largo += parte.length) > MAXIMO) throw new Rechazo(413, "Hay demasiado texto.");
    partes.push(parte);
  }
  try { return JSON.parse(await new Blob(partes).text()); } catch { throw new Rechazo(400, "Formato incorrecto."); }
}

export default {
  async fetch(peticion, env) {
    const origen = peticion.headers.get("Origin") ?? "", permitido = env.ORIGENES.split(",").includes(origen);
    const cabeceras = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", Vary: "Origin", ...(permitido ? { "Access-Control-Allow-Origin": origen } : {}) };
    try {
      if (!permitido) throw new Rechazo(403, "No disponible.");
      if (new URL(peticion.url).pathname !== "/chat") throw new Rechazo(404, "No disponible.");
      if (peticion.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...cabeceras, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" } });
      if (peticion.method !== "POST") throw new Rechazo(405, "No disponible.");
      // Con las dos claves manda la de Claude. La de Groq queda para volver atrás.
      const clave = env.CLAUDE_KEY || env.GROQ_KEY;
      if (!clave) throw new Rechazo(503, "Falta la clave del asistente.");
      const quien = await huella(peticion.headers.get("CF-Connecting-IP") ?? "local", clave);
      if (!(await env.POR_MINUTO.limit({ key: quien })).success) throw new Rechazo(429, "Vas muy rápido. Espera un minuto e intenta de nuevo.");
      const mensajes = conversacion(await cuerpo(peticion));
      const tope = await env.CONTADOR.get(env.CONTADOR.idFromName("sitio")).pedir(quien, Number(env.POR_VISITANTE), Number(env.POR_DIA));
      if (tope) throw new Rechazo(429, tope === "dia" ? "Por hoy ya no puedo responder más preguntas." : "Llegaste al máximo de preguntas de hoy.");
      const { text, models, whatsapp, status } = await responder(mensajes, { clave });
      return Response.json({ text, models, whatsapp, status }, { headers: cabeceras });
    } catch (e) {
      const conocido = e instanceof Rechazo;
      if (!conocido) console.error("Error interno", e?.name);
      return Response.json({ message: conocido ? e.message : "No se pudo completar la operación." }, { status: conocido ? e.estado : 500, headers: cabeceras });
    }
  },
};
