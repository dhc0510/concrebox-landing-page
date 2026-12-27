"use client";

import { House, MessageCircle, Ruler } from "lucide-react";
import { useEffect, useState } from "react";
import { assistantUrl, openChatEvent } from "@/data/asistente";
import { ChatFigure } from "./ChatFigure";

/** Barra fija en teléfono y tableta: lo más usado queda siempre a un toque y nunca tapa el contenido a medias. */
export function QuickBar({ whatsapp }: { whatsapp: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // En la primera pantalla el inicio ya trae estos accesos.
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.3);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav className={`quick-bar ${visible ? "is-visible" : ""}`} aria-label="Accesos rápidos" inert={!visible}>
      <a href="#ver-modelos">
        <House size={22} aria-hidden="true" />
        Modelos
      </a>
      <a href="#terreno">
        <Ruler size={22} aria-hidden="true" />
        Mi terreno
      </a>
      {assistantUrl && (
        <button type="button" onClick={() => window.dispatchEvent(new Event(openChatEvent))}>
          <ChatFigure />
          Pregúntame
        </button>
      )}
      <a href={whatsapp} target="_blank" rel="noopener noreferrer">
        <MessageCircle size={22} aria-hidden="true" />
        WhatsApp
      </a>
    </nav>
  );
}
