"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import diaAlta from "@/assets/inicio/hora-dia-alta.avif";
import diaAltaWebp from "@/assets/inicio/hora-dia-alta.webp";
import diaAncha from "@/assets/inicio/hora-dia-ancha.avif";
import diaAnchaWebp from "@/assets/inicio/hora-dia-ancha.webp";
import nocheAlta from "@/assets/inicio/hora-noche-alta.avif";
import nocheAltaWebp from "@/assets/inicio/hora-noche-alta.webp";
import nocheAncha from "@/assets/inicio/hora-noche-ancha.avif";
import nocheAnchaWebp from "@/assets/inicio/hora-noche-ancha.webp";
import tardeAlta from "@/assets/inicio/hora-tarde-alta.avif";
import tardeAltaWebp from "@/assets/inicio/hora-tarde-alta.webp";
import tardeAncha from "@/assets/inicio/hora-tarde-ancha.avif";
import tardeAnchaWebp from "@/assets/inicio/hora-tarde-ancha.webp";
import { HeroCopy, HeroFacts } from "./HeroCopy";

const photos = {
  dia: { alta: diaAlta, altaWebp: diaAltaWebp, ancha: diaAncha, anchaWebp: diaAnchaWebp },
  tarde: { alta: tardeAlta, altaWebp: tardeAltaWebp, ancha: tardeAncha, anchaWebp: tardeAnchaWebp },
  noche: { alta: nocheAlta, altaWebp: nocheAltaWebp, ancha: nocheAncha, anchaWebp: nocheAnchaWebp },
};
/** Un teléfono vertical solo muestra el centro de la foto: recibe ese recorte y pesa la mitad. */
const tall = "(max-width: 700px) and (max-aspect-ratio: 7/10)";

function Photo({ hour, alt, first }: { hour: keyof typeof photos; alt: string; first?: boolean }) {
  const photo = photos[hour];
  return (
    <picture>
      <source media={tall} type="image/avif" srcSet={photo.alta.src} />
      <source media={tall} type="image/webp" srcSet={photo.altaWebp.src} />
      <source type="image/avif" srcSet={photo.ancha.src} />
      <img
        src={photo.anchaWebp.src}
        alt={alt}
        width={photo.anchaWebp.width}
        height={photo.anchaWebp.height}
        draggable={false}
        decoding="async"
        fetchPriority={first ? "high" : "low"}
      />
    </picture>
  );
}

const start = 0.02;
const end = 1;
const soft = (t: number) => t * t * (3 - 2 * t);
const between = (value: number, from: number, to: number) => soft(Math.min(Math.max((value - from) / (to - from), 0), 1));

/** De 12:00 del día a 9:00 de la noche. */
const clock = (value: number) => {
  const minutes = Math.round((value * 540) / 10) * 10;
  const hour = Math.floor(minutes / 60) || 12;
  return `${hour}:${String(minutes % 60).padStart(2, "0")} p. m.`;
};

/** Inicio: anochece una vez al abrir y después cada quien cambia la hora arrastrando la foto o la barra. */
export function HeroDayNight() {
  const stageRef = useRef<HTMLDivElement>(null);
  const sunsetRef = useRef<HTMLDivElement>(null);
  const nightRef = useRef<HTMLDivElement>(null);
  const rangeRef = useRef<HTMLInputElement>(null);
  const hourRef = useRef<HTMLOutputElement>(null);
  const frame = useRef(0);
  /** La tarde y la noche se descargan después de la primera foto, para que la página abra rápido. */
  const [allHours, setAllHours] = useState(false);
  const drag = useRef<{ x: number; value: number; width: number } | null>(null);

  const show = (value: number) => {
    const stage = stageRef.current;
    if (!stage || !sunsetRef.current || !nightRef.current || !rangeRef.current || !hourRef.current) return;
    sunsetRef.current.style.opacity = String(Math.max(between(value, 0.05, 0.48), 0.001));
    nightRef.current.style.opacity = String(Math.max(between(value, 0.46, 0.94), 0.001));
    stage.style.setProperty("--hour", String(value));
    stage.dataset.night = String(value > 0.62);
    rangeRef.current.value = String(Math.round(value * 100));
    rangeRef.current.setAttribute("aria-valuetext", clock(value));
    hourRef.current.textContent = clock(value);
  };
  const stop = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  };

  useEffect(() => {
    if (document.readyState === "complete") {
      const timer = window.setTimeout(() => setAllHours(true), 0);
      return () => window.clearTimeout(timer);
    }
    const onLoad = () => setAllHours(true);
    window.addEventListener("load", onLoad, { once: true });
    return () => window.removeEventListener("load", onLoad);
  }, []);

  useEffect(() => {
    if (!allHours) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (!rangeRef.current?.dataset.touched) show(end);
      return;
    }
    let cancelled = false;
    // Empieza cuando las tres fotos están listas, para que no salte.
    const images = [...(stageRef.current?.querySelectorAll("img") ?? [])];
    Promise.allSettled(images.map((image) => image.decode())).then(() => {
      if (cancelled || rangeRef.current?.dataset.touched) return;
      const from = performance.now() + 700;
      const step = (now: number) => {
        const t = Math.min(Math.max((now - from) / 5200, 0), 1);
        show(start + (end - start) * (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2));
        frame.current = t < 1 ? requestAnimationFrame(step) : 0;
      };
      frame.current = requestAnimationFrame(step);
    });
    return () => {
      cancelled = true;
      stop();
    };
  }, [allHours]);

  const take = () => {
    stop();
    setAllHours(true);
    if (rangeRef.current) rangeRef.current.dataset.touched = "true";
  };
  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest("a, button, input")) return;
    drag.current = {
      x: event.clientX,
      value: Number(rangeRef.current?.value ?? 100) / 100,
      width: Math.min(event.currentTarget.clientWidth * 0.75, 620),
    };
  };
  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const from = drag.current;
    if (!from) return;
    const moved = event.clientX - from.x;
    if (Math.abs(moved) < 5 && !stageRef.current?.dataset.dragging) return;
    if (stageRef.current && !stageRef.current.dataset.dragging) {
      take();
      stageRef.current.dataset.dragging = "true";
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    show(Math.min(Math.max(from.value + moved / from.width, 0), 1));
  };
  const onEnd = () => {
    drag.current = null;
    delete stageRef.current?.dataset.dragging;
  };

  return (
    <section id="inicio" className="hour">
      <div
        className="hour__stage"
        ref={stageRef}
        style={{ "--hour": start } as CSSProperties}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onEnd}
        onPointerCancel={onEnd}
      >
        <div className="hour__photo">
          <Photo hour="dia" alt="Casa modular CONCREBOX con terraza y piscina entre árboles tropicales" first />
          <div ref={sunsetRef} style={{ opacity: 0.001 }}>
            {allHours && <Photo hour="tarde" alt="" />}
          </div>
          <div ref={nightRef} style={{ opacity: 0.001 }}>
            {allHours && <Photo hour="noche" alt="" />}
          </div>
        </div>
        <div className="hour__shade" />
        <div className="hour__content">
          <div className="hour__control">
            <span className="hour__label">
              <span>Desliza y cambia la hora</span> <output ref={hourRef}>{clock(start)}</output>
            </span>
            <span className="hour__track">
              <Sun size={18} aria-hidden="true" />
              <input
                ref={rangeRef}
                type="range"
                min={0}
                max={100}
                defaultValue={start * 100}
                aria-valuetext={clock(start)}
                aria-label="Hora del día"
                onPointerDown={take}
                onKeyDown={take}
                onChange={(event) => {
                  take();
                  show(Number(event.currentTarget.value) / 100);
                }}
              />
              <Moon size={18} aria-hidden="true" />
            </span>
          </div>
          <HeroCopy />
        </div>
      </div>
      <HeroFacts />
    </section>
  );
}
