"use client";

import Image from "next/image";
import { ArrowLeft, ArrowRight, Ruler, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { openModelEvent } from "@/data/asistente";
import { catalogModels } from "@/data/catalog";
import { lotModels, tryOnLotEvent } from "@/data/terreno";
import { useNear } from "./useNear";

/** Vitrina: todas las casas del catálogo, una a la vez. Se actualiza sola con `data/catalog.ts`. */
export function ModelShowcase() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const near = useNear(sectionRef);
  const listRef = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);
  const model = catalogModels[current];

  // La casa del centro queda al frente y las de los lados, un paso atrás.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const cards = [...list.children] as HTMLElement[];
      const step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : list.clientWidth;
      const place = list.scrollLeft / step;
      setCurrent(Math.min(Math.max(Math.round(place), 0), cards.length - 1));
      if (calm) return;
      cards.forEach((card, index) => {
        const away = index - place;
        if (Math.abs(away) > 2.5) return;
        const far = Math.min(Math.abs(away), 1.5);
        card.style.setProperty("--away", String(Math.max(Math.min(away, 1.5), -1.5)));
        card.style.setProperty("--far", String(far));
      });
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    draw();
    const size = new ResizeObserver(wake);
    size.observe(list);
    list.addEventListener("scroll", wake, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      list.removeEventListener("scroll", wake);
    };
  }, []);

  const go = (index: number) => {
    const list = listRef.current;
    const card = list?.children[index] as HTMLElement | undefined;
    if (!list || !card) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.scrollTo({ left: card.offsetLeft - (list.children[0] as HTMLElement).offsetLeft, behavior: calm ? "auto" : "smooth" });
  };

  return (
    <div className={`showcase ${near ? "is-near" : ""}`} id="vitrina" ref={sectionRef}>
      <div className="showcase__head">
        <h2>Elige la tuya</h2>
        <p>Toca la que te guste para ver su ficha.</p>
      </div>

      <ul className="showcase__list" ref={listRef} aria-label="Casas del catálogo">
        {catalogModels.map((item, index) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() =>
                index === current
                  ? window.dispatchEvent(new CustomEvent(openModelEvent, { detail: item.id }))
                  : go(index)
              }
              onFocus={(event) => event.currentTarget.matches(":focus-visible") && go(index)}
            >
              <span className="sr-only">Ver la ficha de </span>
              <span className="showcase__photo">
                <Image src={item.images[0].src} alt="" fill loading="lazy" sizes="(max-width: 760px) 82vw, 760px" />
              </span>
              <span className="showcase__info">
                <b>{item.name}</b>
                <span>{item.area}</span>
                {item.price && <span>{item.price}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <div className="showcase__nav">
        <button type="button" onClick={() => go(current - 1)} disabled={current === 0} aria-label="Casa anterior">
          <ArrowLeft size={20} />
        </button>
        <span aria-live="polite">
          <b>{current + 1}</b> de {catalogModels.length}
        </span>
        <button
          type="button"
          onClick={() => go(current + 1)}
          disabled={current === catalogModels.length - 1}
          aria-label="Casa siguiente"
        >
          <ArrowRight size={20} />
        </button>
      </div>

      <div className="showcase__actions">
        <a className="hero-action hero-action--main" href="#ver-modelos">
          <SlidersHorizontal size={20} aria-hidden="true" /> <span>Ver todos con filtros</span>
        </a>
        {lotModels.some((item) => item.id === model.id) && (
          <button
            type="button"
            className="hero-action"
            onClick={() => window.dispatchEvent(new CustomEvent(tryOnLotEvent, { detail: model.id }))}
          >
            <Ruler size={20} aria-hidden="true" /> <span>Probar esta en mi terreno</span>
          </button>
        )}
      </div>
    </div>
  );
}
