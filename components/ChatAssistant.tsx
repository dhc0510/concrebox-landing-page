"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { assistantUrl, openChatEvent } from "@/data/asistente";
import { ChatFigure } from "./ChatFigure";

const ChatPanel = dynamic(() => import("./ChatPanel").then((m) => m.ChatPanel), {
  ssr: false,
});

/** Botón del asistente. La conversación se descarga al abrirla. */
export function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const returnFocus = useRef(false);

  useEffect(() => {
    if (open || !returnFocus.current) return;
    returnFocus.current = false;
    (openerRef.current ?? buttonRef.current)?.focus({ preventScroll: true });
    openerRef.current = null;
  }, [open]);

  useEffect(() => {
    const onOpen = () => {
      openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setOpen(true);
    };
    window.addEventListener(openChatEvent, onOpen);
    return () => window.removeEventListener(openChatEvent, onOpen);
  }, []);

  const close = useCallback((focusButton = true) => {
    returnFocus.current = focusButton;
    setOpen(false);
  }, []);

  if (!assistantUrl) return null;
  if (open) return <ChatPanel onClose={close} />;
  return (
    <button
      ref={buttonRef}
      type="button"
      className="chat-launcher"
      onClick={() => setOpen(true)}
      aria-label="Preguntar al asistente de CONCREBOX"
    >
      <ChatFigure />
      <span>Pregúntame</span>
    </button>
  );
}
