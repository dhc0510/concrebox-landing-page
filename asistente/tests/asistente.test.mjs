import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { catalogModels as modelos } from "../../data/catalog.ts";
import { condicionSinDato, informacion, listaPorDormitorios, llano, malContadas, nombresBien, problema } from "../src/conocimiento.mjs";
import { conversacion, crear } from "../src/responder.mjs";

const leer = (r) => readFileSync(new URL(r, import.meta.url), "utf8"), marca = leer("../MARCA.txt"), extra = leer("../INFORMACION-EXTRA.txt");
const info = informacion(modelos, marca, extra);
const falla = (texto, dicho = "") => problema(texto, dicho, info, modelos);
const groq = (...respuestas) => async () => Response.json({ choices: [{ message: { content: JSON.stringify({ status: "answered", models: [], whatsapp: false, ...respuestas.shift() }) } }] });

test("todo el catálogo está en la información", () => {
  assert.equal(modelos.length, 23);
  for (const m of modelos) for (const dato of [m.name, m.price, m.area, m.description, ...m.features]) assert.ok(info.includes(dato), m.name + ": " + dato);
});
test("el resumen agrupa bien", () => {
  assert.match(info, /Más barato: Modelo Barva\. Más caro: Modelo Térraba\./);
  assert.match(info, /Con 2 dormitorios y 2 baños: Casa Hawai, Modelo Tapantí, Modelo Irazú, Modelo Miravalles\./);
  assert.match(info, /Con piscina: Casa Hawai\. Con piscina dibujada pero no incluida en el precio: Modelo Arenal\./);
  assert.match(info, /Sin terraza: Casa Dubái\./);
});
test("los datos de contacto y las preguntas frecuentes coinciden con la página", () => {
  const pagina = leer("../../components/LandingPage.tsx");
  for (const dato of ["+507 6827-2867", "concreboxpty@hotmail.com", "@concrebox_pty", "Parque Industrial Tocumen Storage"]) { assert.ok(pagina.includes(dato)); assert.ok(marca.includes(dato)); }
  for (const frase of ["depende del modelo, el acceso y las condiciones del terreno", "privacidad, experiencia del huésped, eficiencia operativa y atractivo fotográfico"]) { assert.ok(pagina.includes(frase)); assert.ok(marca.includes(frase)); }
});
test("las notas con # no llegan al chatbot y lo demás sí", () => {
  assert.ok(!info.includes("Garantía"));
  assert.ok(informacion(modelos, marca, "\uFEFF# nota\nGarantía de prueba").includes("Garantía de prueba"));
});
test("cuenta las casas por dormitorios sin separar por baños", () => {
  assert.match(info, /Con 2 dormitorios, sin importar los baños, hay 11: .*Tapantí, Modelo Irazú.*Modelo Miravalles/);
});
test("la lista por recámaras sale completa aunque la IA la corte o sume Térraba", () => {
  const mala = "Hay 12 modelos con 2 recámaras. Algunos son Casa New York, Modelo Tenorio y Modelo Térraba.";
  const lista = (q, r = mala) => listaPorDormitorios(r, q, q, modelos), bien = lista("¿Qué casas tienen 2 recámaras?");
  assert.match(bien, /^Hay 11 modelos con 2 recámaras: Casa New York, .* y Casa Londres\./);
  assert.ok(!bien.includes("Térraba"));
  assert.equal(lista("¿Qué casas tienen dos recámaras?", bien), "");
  assert.match(lista("¿Cuáles tienen 3 recámaras?"), /^Hay 3 modelos con 3 recámaras: .*Térraba tiene 2 recámaras más 1 de servicio\./);
  for (const q of ["Hola, ¿qué casas hay con 2 cuartos?", "¿Cuántas casas de dos habitaciones tienen?", "¿Qué modelos tienen 2 dormitorios?"]) assert.ok(lista(q), q);
  for (const t of ["Hay 12 modelos con 2 recámaras.", "We have 12 houses with 2 bedrooms.", "Tenemos 4 casas de tres dormitorios."]) assert.ok(malContadas(t, "", modelos), t);
  for (const t of ["Hay 11 modelos con 2 recámaras.", "Hay 4 modelos con 2 recámaras y 2 baños.", "Te muestro 3 opciones."]) assert.equal(malContadas(t, "", modelos), "", t);
  assert.equal(malContadas("Hay 3 modelos con 2 recámaras.", "Tengo 82 mil", modelos), "");
  for (const q of ["¿Qué casa de 2 recámaras es la más barata?", "¿Qué casas de 2 recámaras tienen piscina?", "Tengo 90 mil, ¿qué casas de 2 recámaras hay?", "¿Cuáles tienen 2 o 3 recámaras?", "¿Qué garantía tienen las casas de 2 recámaras?", "¿Qué incluye la casa de 2 recámaras?", "¿Qué casas NO tienen 2 recámaras?", "¿Qué precio tienen las casas de 2 recámaras?", "Hola"]) assert.equal(lista(q), "", q);
});
test("en una conversación, la lista por recámaras no tapa las preguntas siguientes", async () => {
  const responder = crear({ modelos, marca, extra }), antes = [{ role: "user", content: "¿Qué casas tienen 2 recámaras?" }, { role: "assistant", content: "Hay 11." }];
  const sigue = (content, answer, previos = antes) => responder([...previos, { role: "user", content }], { clave: "x", pedir: groq({ answer }) }).then((r) => r.text);
  for (const [q, a] of [["¿Dónde están ubicados?", "En Tocumen."], ["¿Cómo las construyen?", "En planta."], ["Gracias", "Con gusto."]]) assert.equal(await sigue(q, a), a);
  assert.match(await sigue("¿Y cuáles tienen 3 recámaras?", "Algunas.", [{ role: "user", content: "Hola" }, { role: "assistant", content: "Hola." }]), /^Hay 3 modelos/);
  assert.equal(await sigue("¿Cuáles tienen 2 recámaras?", "Casa New York.", [{ role: "user", content: "Tengo 75 mil" }, { role: "assistant", content: "Bien." }]), "Casa New York.");
});
test("no afirma materiales ni resistencia que la empresa no ha dado", () => {
  for (const t of ["Las casas son de acero.", "Están hechas de concreto.", "Resisten terremotos.", "They are earthquake resistant.", "Tienen estructura metálica.", "Las paredes son de gypsum.", "Tienen aislamiento térmico.", "Resisten vientos fuertes.", "They withstand strong winds.", "La estructura es de hierro.", "Son de acero. No tengo otros datos.", "Resisten sismos sin problema, consulta por WhatsApp.", "Las casas de 2 recámaras resisten terremotos."]) assert.ok(condicionSinDato(t, marca), t);
  for (const t of ["No tengo ese dato sobre la resistencia a sismos.", "No puedo asegurar que resistan sismos.", "No sé si son de acero.", "Entiendo tu preocupación por los terremotos. No tengo ese dato.", "En concreto, te conviene Orosí.", "Pide por WhatsApp que te confirmen si resisten sismos.", "Los módulos se arman en planta y los paneles se cortan a medida."]) assert.equal(condicionSinDato(t, marca), "", t);
});
test("detecta cifras inventadas y precios cruzados", () => {
  assert.equal(falla("La Casa Tokio cuesta B/. 95,641.50 y mide 99.23 m²."), "");
  assert.equal(falla("Escríbenos al +507 6827-2867."), "");
  assert.equal(falla("Hasta 60,000 tienes la Casa Bangkok.", "algo de menos de 60 mil o 60000"), "");
  assert.ok(falla("La Casa Tokio cuesta B/. 95,000.00."));
  assert.ok(falla("La Casa Tokio cuesta B/. 48,365.50."));
  assert.ok(falla("Mide 23.5 m²."));
  for (const dicho of ["Tengo 60 mil dólares", "hasta 60k", "60mil"]) assert.equal(falla("Hasta 60,000 tienes la Casa Bangkok.", dicho), "");
  assert.ok(falla("Hasta 70,000 tienes la Casa Bangkok.", "Tengo 60 mil dólares"));
  assert.ok(falla("Cuesta 60,000.00.", "de 60 metros"));
});
test("corrige nombres mal escritos sin tocar lo demás", () => {
  assert.equal(nombresBien("El Modelo Térrava y la Casa Dubai. La Casa New York y la Casa Bali.", modelos), "El Modelo Térraba y la Casa Dubái. La Casa New York y la Casa Bali.");
});
test("si un modelo de IA no tiene cupo, responde el siguiente", async () => {
  const usados = [], responder = crear({ modelos, marca, extra });
  const r = await responder([{ role: "user", content: "hola" }], { clave: "x", pedir: async (_, o) => { const { model } = JSON.parse(o.body); usados.push(model); return usados.length === 1 ? new Response("", { status: 429, headers: { "Retry-After": "900" } }) : groq({ answer: "Hola." })(); } });
  assert.equal(r.text, "Hola."); assert.deepEqual(usados, ["openai/gpt-oss-120b", "openai/gpt-oss-20b"]);
});
test("corrige una vez y, si insiste, no da el dato", async () => {
  const responder = crear({ modelos, marca, extra }), yo = [{ role: "user", content: "precio de Tokio" }];
  const bien = await responder(yo, { clave: "x", pedir: groq({ answer: "Tokio cuesta B/. 1,234.00" }, { answer: "La Casa Tokio cuesta B/. 95,641.50." }) });
  assert.deepEqual([bien.text, bien.models], ["La Casa Tokio cuesta B/. 95,641.50.", [22]]);
  const mal = await responder(yo, { clave: "x", pedir: groq({ answer: "B/. 1,234.00" }, { answer: "B/. 1,234.00" }) });
  assert.deepEqual([mal.status, mal.whatsapp], ["unknown", true]);
});
const CLAVE = "sk-ant-prueba", hola = [{ role: "user", content: "hola" }];
const claude = (datos, stop_reason = "end_turn") => Response.json({ content: [{ type: "thinking", thinking: "" }, { type: "text", text: JSON.stringify({ status: "answered", models: [], whatsapp: false, ...datos }) }], stop_reason, usage: {} });
test("con clave de Claude solo se llama a Claude, sin opciones que ya no acepta", async () => {
  const pedidos = [], responder = crear({ modelos, marca, extra });
  const r = await responder(hola, { clave: CLAVE, pedir: async (url, o) => { pedidos.push([url, o]); return claude({ answer: "Hola." }); } });
  assert.equal(r.text, "Hola."); assert.equal(pedidos.length, 1);
  const [url, { headers, body }] = pedidos[0], enviado = JSON.parse(body);
  assert.equal(url, "https://api.anthropic.com/v1/messages"); assert.equal(headers["X-Api-Key"], CLAVE); assert.ok(!body.includes(CLAVE));
  assert.equal(enviado.model, "claude-haiku-5-5"); assert.ok(!("temperature" in enviado)); assert.deepEqual(enviado.messages, hola);
});
test("Claude: rechazo, respuesta cortada, sin saldo y corrección", async () => {
  const responder = crear({ modelos, marca, extra }), con = (...r) => responder(hola, { clave: CLAVE, pedir: async () => r.shift() });
  assert.equal((await con(claude({}, "refusal"))).status, "off_topic");
  assert.equal((await con(claude({ answer: "Ho" }, "max_tokens"), claude({ answer: "Hola." }))).text, "Hola.");
  await assert.rejects(con(claude({ answer: "Ho" }, "max_tokens"), claude({ answer: "Ho" }, "max_tokens")), { estado: 503 });
  await assert.rejects(con(new Response("", { status: 400 })), { estado: 503 });
  await assert.rejects(con(new Response("", { status: 429, headers: { "Retry-After": "900" } })), { estado: 429 });
  assert.equal((await con(claude({ answer: "Tokio cuesta B/. 1,234.00" }), claude({ answer: "La Casa Tokio cuesta B/. 95,641.50." }))).text, "La Casa Tokio cuesta B/. 95,641.50.");
});
test("límite de Groq y conversación", async () => {
  const responder = crear({ modelos, marca, extra });
  await assert.rejects(responder([{ role: "user", content: "hola" }], { clave: "x", pedir: async () => new Response("", { status: 429, headers: { "Retry-After": "900" } }) }), { estado: 429 });
  assert.throws(() => conversacion({ messages: [{ role: "system", content: "x" }] }), { estado: 400 });
  assert.throws(() => conversacion({ messages: [{ role: "user", content: "x".repeat(401) }] }), { estado: 400 });
  assert.equal(conversacion({ messages: Array.from({ length: 21 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "t" + i })) }).length, 7);
  assert.equal(llano("Zurquí"), "zurqui");
});

test("no afirma ni niega condiciones que la empresa no escribió", () => {
  const mal = ["El precio no incluye transporte, instalación ni impuestos. Puedes confirmar por WhatsApp.", "Sí, ofrecemos financiamiento.", "Tiene garantía de 5 años.", "The price includes delivery."];
  const bien = ["No tenemos información sobre garantía ni financiamiento en cuotas.", "No hay información sobre garantía.", "La información no incluye datos sobre financiamiento.", "No tengo ese dato; el equipo te confirma por WhatsApp si el precio incluye transporte.", "El precio del Arenal no incluye la piscina.", "La Casa Bali cuesta B/. 71,000.00."];
  for (const x of mal) assert.notEqual(condicionSinDato(x, ""), "", x);
  for (const x of bien) assert.equal(condicionSinDato(x, ""), "", x);
  assert.equal(condicionSinDato("Sí, ofrecemos financiamiento.", "Ofrecemos financiamiento con bancos."), "");
});
