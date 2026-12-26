"use client";

import Image from "next/image";
import { ArrowUp, MessageCircle, RotateCcw, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { assistantUrl, openModelEvent } from "@/data/asistente";
import { catalogModels, type CatalogModel } from "@/data/catalog";
import { ChatFigure } from "./ChatFigure";

type Reply = { text: string; models: number[]; whatsapp: boolean };
type Turn = { question: string; reply?: Reply; error?: string; retry?: boolean };

const storageKey = "concrebox-chat";
const maxLength = 400;
const suggestions = [
  "¿Cuál es el modelo más económico?",
  "Busco una casa de 2 recámaras",
  "¿Cómo es el proceso?",
  "¿Sirven para Airbnb?",
];

function readTurns(): Turn[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey) || "[]");
    return Array.isArray(saved)
      ? saved.filter((turn) => typeof turn?.question === "string" && typeof turn.reply?.text === "string" && Array.isArray(turn.reply.models))
      : [];
  } catch {
    return [];
  }
}

async function ask(turns: Turn[], question: string): Promise<Reply> {
  const messages = turns
    .filter((turn) => turn.reply)
    .slice(-3)
    .flatMap((turn) => [
      { role: "user", content: turn.question },
      { role: "assistant", content: turn.reply!.text },
    ]);
  const response = await fetch(`${assistantUrl}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages: [...messages, { role: "user", content: question }] }),
    signal: AbortSignal.timeout(60000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(response.status === 429 || response.status === 400 ? body.message : "");
  return body;
}

function whatsappLink(models: CatalogModel[]) {
  const about = models.length
    ? `quiero más información sobre ${models.map((model) => model.name).join(", ")}.`
    : "quiero más información sobre las casas modulares.";
  return `https://wa.me/50768272867?text=${encodeURIComponent(`Hola, vi la página de CONCREBOX y ${about}`)}`;
}

function WhatsAppLink({ models = [] }: { models?: CatalogModel[] }) {
  return (
    <a className="chat__whatsapp" href={whatsappLink(models)} target="_blank" rel="noopener noreferrer">
      <MessageCircle size={18} aria-hidden="true" /> Consultar por WhatsApp
    </a>
  );
}

export function ChatPanel({ onClose }: { onClose: (focusButton?: boolean) => void }) {
  const [turns, setTurns] = useState<Turn[]>(readTurns);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  // En el celular ocupa toda la pantalla y la página de atrás queda quieta.
  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const previous = document.body.style.overflow;
    const update = () => {
      setSheet(media.matches);
      document.body.style.overflow = media.matches ? "hidden" : previous;
    };
    update();
    media.addEventListener("change", update);
    // En el celular el teclado taparía el saludo: el foco va al panel.
    (media.matches ? panelRef.current : inputRef.current)?.focus({ preventScroll: true });
    return () => {
      media.removeEventListener("change", update);
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const log = logRef.current;
    const last = log?.querySelector<HTMLElement>(".chat__turn:last-of-type");
    if (log && last) log.scrollTo({ top: busy ? log.scrollHeight : last.offsetTop - 14 });
  }, [turns, busy]);

  useEffect(() => {
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(turns.filter((turn) => turn.reply).slice(-12)));
    } catch {
      /* Sin almacenamiento, el chat funciona igual. */
    }
  }, [turns]);

  async function send(value: string) {
    const question = value.trim();
    if (!question || busy) return;
    const previous = turns.filter((turn) => turn.reply);
    setText("");
    setBusy(true);
    setTurns([...previous, { question }]);
    let result: Partial<Turn>;
    try {
      result = { reply: await ask(previous, question) };
    } catch (error) {
      const known = error instanceof Error && error.name === "Error" ? error.message : "";
      result = { error: known || "No pude responder. Tu pregunta sigue aquí.", retry: true };
    }
    if (!alive.current) return;
    setTurns([...previous, { question, ...result }]);
    setBusy(false);
  }

  function openModel(model: CatalogModel) {
    if (sheet) onClose(false);
    window.dispatchEvent(new CustomEvent(openModelEvent, { detail: model.id }));
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") onClose();
    if (event.key !== "Tab" || !sheet) return;
    const items = [...panelRef.current!.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input, [tabindex='0']")];
    const active = document.activeElement;
    if (event.shiftKey && (active === items[0] || active === panelRef.current)) {
      event.preventDefault();
      items.at(-1)?.focus();
    } else if (!event.shiftKey && active === items.at(-1)) {
      event.preventDefault();
      items[0]?.focus();
    }
  }

  return (
    <section
      ref={panelRef}
      className="chat"
      role="dialog"
      aria-modal={sheet || undefined}
      aria-label="Chat con el asistente de CONCREBOX"
      tabIndex={-1}
      onKeyDown={onKeyDown}
    >
      <header className="chat__header">
        <ChatFigure />
        <div>
          <strong>Asistente CONCREBOX</strong>
          <small>Responde con inteligencia artificial</small>
        </div>
        <button type="button" onClick={() => onClose()} aria-label="Cerrar chat">
          <X aria-hidden="true" />
        </button>
      </header>

      <div ref={logRef} className="chat__log" role="log" aria-live="polite" tabIndex={0} aria-label="Conversación">
        <p className="chat__message">
          Hola. Te ayudo a encontrar tu casa modular: pregúntame por modelos, precios, medidas o cómo trabajamos.
        </p>
        {!turns.length && (
          <div className="chat__suggestions">
            {suggestions.map((item) => (
              <button key={item} type="button" onClick={() => void send(item)}>
                {item}
              </button>
            ))}
          </div>
        )}
        {turns.map((turn, index) => {
          const models = (turn.reply?.models ?? []).flatMap((id) => catalogModels.find((model) => model.id === id) ?? []);
          return (
            <div key={index} className="chat__turn">
              <p className="chat__message chat__message--mine">{turn.question}</p>
              {turn.reply && <p className="chat__message">{turn.reply.text}</p>}
              {models.length > 0 && (
                <div className="chat__models">
                  {models.map((model) => (
                    <button key={model.id} type="button" onClick={() => openModel(model)} aria-label={`Ver ${model.name}`}>
                      <Image src={model.images[0].src} alt="" width={96} height={96} />
                      <span>
                        <strong>{model.name}</strong>
                        {model.price && <b>{model.price}</b>}
                        <small>{model.area}</small>
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {turn.reply?.whatsapp && <WhatsAppLink models={models} />}
              {turn.error && (
                <div className="chat__error" role="alert">
                  <span>{turn.error}</span>
                  {turn.retry && (
                    <button type="button" onClick={() => void send(turn.question)}>
                      <RotateCcw size={15} aria-hidden="true" /> Intentar de nuevo
                    </button>
                  )}
                </div>
              )}
              {turn.error && <WhatsAppLink />}
              {!turn.reply && !turn.error && (
                <div className="chat__waiting">
                  <ChatFigure thinking />
                  <span>Buscando la respuesta…</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <footer className="chat__footer">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void send(text);
          }}
        >
          <input
            ref={inputRef}
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={maxLength}
            placeholder="Escribe tu pregunta"
            aria-label="Escribe tu pregunta"
            autoComplete="off"
            enterKeyHint="send"
          />
          <button type="submit" aria-label="Enviar" disabled={!text.trim() || busy}>
            <ArrowUp aria-hidden="true" />
          </button>
        </form>
        <p>No escribas datos personales. Confirma precios y condiciones con CONCREBOX.</p>
      </footer>
    </section>
  );
}
