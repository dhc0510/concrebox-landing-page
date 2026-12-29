import { condicionSinDato, formato, informacion, listaPorDormitorios, malContadas, nombrados, nombresBien, problema, reglas } from "./conocimiento.mjs";

/** En orden. El cupo de Groq se cuenta por modelo: si uno se agota o está ocupado, responde el siguiente con las mismas reglas y la misma revisión. */
export const MODELOS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"];
/** Con una clave de Claude. El más económico: responde con la información que se le da. */
export const CLAUDE = "claude-haiku-5-5";
export const deClaude = (clave) => clave.startsWith("sk-ant-");
const LARGO = 400, TURNOS = 7;
export class Rechazo extends Error {
  constructor(estado, mensaje) { super(mensaje); this.estado = estado; }
}

/** Solo texto, alternado y corto. El navegador no elige modelo, reglas ni largo. */
export function conversacion(entrada) {
  const lista = entrada?.messages;
  if (!Array.isArray(lista) || !lista.length || lista.length > 40) throw new Rechazo(400, "Formato incorrecto.");
  const limpia = lista.slice(-TURNOS).map((m) => {
    if ((m?.role !== "user" && m?.role !== "assistant") || typeof m.content !== "string") throw new Rechazo(400, "Formato incorrecto.");
    return { role: m.role, content: m.content.trim().slice(0, m.role === "user" ? LARGO + 1 : 900) };
  });
  while (limpia[0]?.role === "assistant") limpia.shift();
  const ultima = limpia.at(-1);
  if (ultima?.role !== "user" || !ultima.content || ultima.content.length > LARGO) throw new Rechazo(400, `Escribe una pregunta de hasta ${LARGO} caracteres.`);
  return limpia;
}

const esperar = (s) => new Promise((listo) => setTimeout(listo, s * 1000));

export function crear({ modelos, marca, extra }) {
  // Siempre igual y al inicio: Groq lo guarda y no lo descuenta del cupo en cada pregunta.
  const sistema = reglas + informacion(modelos, marca, extra), empresa = marca + "\n" + extra.replace(/^\s*#.*$/gm, "");
  const revisar = (texto, dicho) => problema(texto, dicho, sistema, modelos) || condicionSinDato(texto, empresa);

  /** Claude razona antes de escribir y eso cuenta en el límite: por eso es más amplio que la respuesta. */
  async function preguntarClaude(mensajes, clave, api, pedir) {
    for (let intento = 0; ; intento++) {
      let r;
      try {
        r = await pedir(api + "/v1/messages", {
          method: "POST", signal: AbortSignal.timeout(25000),
          headers: { "Content-Type": "application/json", "X-Api-Key": clave, "anthropic-version": "2023-06-01" },
          body: JSON.stringify({
            model: CLAUDE, max_tokens: 4000, output_config: { effort: "low", format: { type: "json_schema", schema: formato } },
            // Siempre igual y al inicio: guardado un momento, repetirlo cuesta mucho menos.
            system: [{ type: "text", text: sistema, cache_control: { type: "ephemeral" } }], messages: mensajes,
          }),
        });
      } catch { throw new Rechazo(503, "El asistente no respondió."); }
      if (r.ok) {
        const { content, stop_reason, usage } = await r.json();
        // Un rechazo no es una falla: la pregunta no tiene que ver con las casas.
        if (stop_reason === "refusal") return { status: "off_topic", answer: "Solo puedo ayudarte con CONCREBOX y sus casas.", models: [], whatsapp: false, uso: usage, ia: CLAUDE };
        try {
          if (stop_reason !== "end_turn") throw new Error(stop_reason);
          return { ...JSON.parse(content.findLast((b) => b.type === "text").text), uso: usage, ia: CLAUDE };
        } catch { if (intento) throw new Rechazo(503, "El asistente no respondió."); continue; }
      }
      const espera = Number(r.headers.get("Retry-After")) || 0;
      if (!intento && ((r.status === 429 && espera <= 10) || r.status >= 500)) { await esperar(r.status === 429 ? espera + 0.5 : 0.5); continue; }
      // Solo el número: el detalle podría repetir la pregunta.
      console.error("Claude respondió", r.status);
      if (r.status === 429) throw new Rechazo(429, "Hay varias consultas a la vez. Intenta de nuevo en un minuto.");
      throw new Rechazo(503, "El asistente no está disponible.");
    }
  }

  async function preguntarGroq(mensajes, clave, api, pedir, ias) {
    for (let intento = 0, turno = 0; ; intento++) {
      let r;
      try {
        r = await pedir(api + "/v1/chat/completions", {
          method: "POST", signal: AbortSignal.timeout(25000),
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + clave },
          body: JSON.stringify({
            model: ias[turno], ...(ias[turno].startsWith("openai/") ? { reasoning_effort: "medium", include_reasoning: false } : {}), temperature: 0.2, max_completion_tokens: 1800,
            messages: [{ role: "system", content: sistema }, ...mensajes],
            response_format: { type: "json_schema", json_schema: { name: "respuesta", strict: true, schema: formato } },
          }),
        });
      } catch { throw new Rechazo(503, "El asistente no respondió."); }
      if (r.ok) {
        const { choices, usage } = await r.json();
        try { return { ...JSON.parse(choices[0].message.content), uso: usage, ia: ias[turno] }; } catch { if (intento) throw new Rechazo(503, "El asistente no respondió."); continue; }
      }
      const espera = Number(r.headers.get("Retry-After")) || 0;
      if (r.status === 429 && turno < ias.length - 1) { turno++; intento = -1; continue; }
      if (!intento && ((r.status === 429 && espera <= 10) || r.status >= 500 || r.status === 400)) { await esperar(r.status === 429 ? espera + 0.5 : 0.5); continue; }
      // Solo el número: el detalle podría repetir la pregunta.
      console.error("Groq respondió", r.status);
      if (r.status === 429) throw new Rechazo(429, espera > 120 ? "En este momento no puedo responder más preguntas. Escríbenos por WhatsApp o intenta más tarde." : "Hay varias consultas a la vez. Intenta de nuevo en un minuto.");
      throw new Rechazo(503, "El asistente no está disponible.");
    }
  }

  return async function responder(mensajes, { clave, api = deClaude(clave) ? "https://api.anthropic.com" : "https://api.groq.com/openai", pedir = fetch, ias = MODELOS }) {
    const preguntar = deClaude(clave) ? preguntarClaude : preguntarGroq;
    const dicho = mensajes.filter((m) => m.role === "user").map((m) => m.content).join("\n");
    let r = await preguntar(mensajes, clave, api, pedir, ias);
    r.answer = nombresBien(r.answer, modelos).replace(/ ?\(c[oó]digos? [\d, y]+\)/gi, "");
    let falla = revisar(r.answer, dicho) || malContadas(r.answer, dicho, modelos);
    if (falla) {
      r = await preguntar([...mensajes, { role: "assistant", content: r.answer }, { role: "user", content: `Corrige solo eso en tu respuesta anterior, sin mencionar la corrección. Sigue contestando mi pregunta, en su mismo idioma: «${mensajes.at(-1).content}». ${falla}` }], clave, api, pedir, ias);
      r.answer = nombresBien(r.answer, modelos).replace(/ ?\(c[oó]digos? [\d, y]+\)/gi, "");
      falla = revisar(r.answer, dicho);
    }
    if (falla || !r.answer.trim()) return { text: "Prefiero no darte un dato equivocado. El equipo de CONCREBOX te lo confirma por WhatsApp.", models: [], whatsapp: true, status: "unknown" };
    if (r.status !== "unknown") r.answer = listaPorDormitorios(r.answer, mensajes.at(-1).content, dicho, modelos) || r.answer;
    // Las fichas salen del catálogo: primero las que eligió y luego las que nombró.
    const elegidos = r.models.map((id) => modelos.find((m) => m.id === id)).filter(Boolean);
    const models = r.status === "off_topic" ? [] : [...new Set([...elegidos, ...nombrados(r.answer, modelos)])].slice(0, 8).map((m) => m.id);
    return { text: r.answer.replace(/\*\*/g, "").trim(), models, whatsapp: r.whatsapp || r.status === "unknown" || r.status === "partial", status: r.status, uso: r.uso, ia: r.ia };
  };
}
