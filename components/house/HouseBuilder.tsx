"use client";

import Image from "next/image";
import { Hand, Image as Photo, Box, RotateCcw, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { HouseFinish, HouseLayer, HouseScene } from "./scene";

const parts: { id: HouseLayer; label: string; text: string }[] = [
  { id: "base", label: "Base", text: "El apoyo sobre el que descansa la casa en tu terreno." },
  { id: "estructura", label: "Estructura", text: "El esqueleto que sostiene y da forma al módulo." },
  { id: "paneles", label: "Paneles", text: "Paneles modulares de alta precisión que cierran la casa." },
  { id: "techo", label: "Techo", text: "La cubierta que protege la casa y da sombra a la terraza." },
  { id: "terraza", label: "Terraza", text: "El espacio exterior que conecta la casa con el paisaje." },
];

const finishes: { id: HouseFinish; label: string; color: string }[] = [
  { id: "madera", label: "Madera", color: "#a26c42" },
  { id: "claro", label: "Claro", color: "#e4ddd0" },
  { id: "concreto", label: "Gris", color: "#85888a" },
];

type Status = "photo" | "offer" | "loading" | "ready" | "failed";

function isModest() {
  const device = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  return Boolean(
    device.connection?.saveData ||
      /(^|-)2g|^3g$/.test(device.connection?.effectiveType ?? "") ||
      (device.deviceMemory && device.deviceMemory <= 2),
  );
}

export function HouseBuilder() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<HouseScene | null>(null);
  const motionRef = useRef({ open: 1, light: 0, frame: 0 });
  const [status, setStatus] = useState<Status>("photo");
  const [wanted, setWanted] = useState(false);
  const [showPhoto, setShowPhoto] = useState(false);
  const [open, setOpen] = useState(0);
  const [part, setPart] = useState<HouseLayer | null>(null);
  const [finish, setFinish] = useState<HouseFinish>("madera");
  const [touched, setTouched] = useState(false);

  /** Lleva la casa a una posición. Al quedar armada, enciende las luces. */
  const goTo = (target: number, duration: number) => {
    const current = motionRef.current;
    cancelAnimationFrame(current.frame);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) duration = 0;
    const from = current.open;
    const lightFrom = current.light;
    const lightTo = target < 0.04 ? 1 : 0;
    const started = performance.now();
    const step = (now: number) => {
      const t = duration ? Math.min((now - started) / duration, 1) : 1;
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
      const extra = duration ? Math.min(Math.max((now - started - duration * (lightTo ? 0.85 : 0)) / 700, 0), 1) : 1;
      current.open = from + (target - from) * eased;
      current.light = lightFrom + (lightTo - lightFrom) * extra;
      sceneRef.current?.setOpen(current.open, current.light);
      if (t < 1 || extra < 1) current.frame = requestAnimationFrame(step);
    };
    current.frame = requestAnimationFrame(step);
  };

  // El 3D se descarga solo cuando el visitante se acerca a esta sección.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || wanted) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        if (isModest()) setStatus("offer");
        else setWanted(true);
      },
      { rootMargin: "500px 0px" },
    );
    observer.observe(root);
    return () => observer.disconnect();
  }, [wanted]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const root = rootRef.current;
    if (!wanted || !canvas || !root) return;
    const motion = motionRef.current;
    let cancelled = false;
    let resize: ResizeObserver | undefined;
    let seen: IntersectionObserver | undefined;
    const lost = (event: Event) => {
      event.preventDefault();
      setStatus("failed");
    };
    canvas.addEventListener("webglcontextlost", lost);

    import("./scene")
      .then(({ createHouseScene }) => {
        if (cancelled) return;
        const scene = createHouseScene(canvas, window.innerWidth < 800);
        sceneRef.current = scene;
        const fit = () => scene.resize(canvas.clientWidth, canvas.clientHeight);
        scene.setOpen(motion.open, motion.light);
        fit();
        resize = new ResizeObserver(fit);
        resize.observe(canvas);
        setStatus("ready");
        seen = new IntersectionObserver(
          ([entry]) => {
            if (!entry.isIntersecting) return;
            seen?.disconnect();
            goTo(0, 2600);
          },
          { threshold: 0.35 },
        );
        seen.observe(canvas);
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });

    return () => {
      cancelled = true;
      resize?.disconnect();
      seen?.disconnect();
      cancelAnimationFrame(motion.frame);
      canvas.removeEventListener("webglcontextlost", lost);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [wanted]);

  const drag = useRef<{ x: number; y: number } | null>(null);
  const ready = status === "ready";
  const visible3d = ready && !showPhoto;

  const choosePart = (id: HouseLayer) => {
    const next = part === id ? null : id;
    setPart(next);
    setTouched(true);
    sceneRef.current?.setFocus(next);
    if (next && motionRef.current.open < 0.6) {
      setOpen(100);
      goTo(1, 1100);
    }
  };

  return (
    <div className={`house ${visible3d ? "is-3d" : ""}`} ref={rootRef}>
      <div className="house__stage">
        <Image
          className="house__photo"
          src="/images/system-optimized.jpg"
          alt="Sistema estructural modular de precisión CONCREBOX"
          fill
          sizes="(max-width: 960px) 100vw, 52vw"
        />
        <canvas
          ref={canvasRef}
          className="house__canvas"
          role="img"
          tabIndex={visible3d ? 0 : -1}
          aria-hidden={!visible3d}
          aria-label="Casa modular ilustrativa en 3D. Usa las flechas del teclado para girarla."
          onPointerDown={(event) => {
            drag.current = { x: event.clientX, y: event.clientY };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            const dx = event.clientX - drag.current.x;
            const dy = event.clientY - drag.current.y;
            drag.current = { x: event.clientX, y: event.clientY };
            sceneRef.current?.rotate(-dx * 0.008, event.pointerType === "touch" ? 0 : dy * 0.005);
            if (Math.abs(dx) > 2) setTouched(true);
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onKeyDown={(event) => {
            const moves: Record<string, [number, number]> = {
              ArrowLeft: [-0.18, 0],
              ArrowRight: [0.18, 0],
              ArrowUp: [0, 0.1],
              ArrowDown: [0, -0.1],
            };
            const move = moves[event.key];
            if (!move) return;
            event.preventDefault();
            sceneRef.current?.rotate(...move);
          }}
        />
        {visible3d && (
          <>
            <p className={`house__hint ${touched ? "is-done" : ""}`} aria-hidden="true">
              <Hand size={15} /> Arrastra para girar
            </p>
            <div className="house__turn">
              <button type="button" onClick={() => sceneRef.current?.rotate(-0.4, 0)} aria-label="Girar la casa a la izquierda">
                <RotateCcw size={17} />
              </button>
              <button type="button" onClick={() => sceneRef.current?.rotate(0.4, 0)} aria-label="Girar la casa a la derecha">
                <RotateCw size={17} />
              </button>
            </div>
          </>
        )}
        {ready && (
          <button type="button" className="house__switch" onClick={() => setShowPhoto(!showPhoto)}>
            {showPhoto ? <Box size={15} /> : <Photo size={15} />}
            {showPhoto ? "Ver en 3D" : "Ver foto"}
          </button>
        )}
        {status === "offer" && (
          <button
            type="button"
            className="button button--gold house__offer"
            onClick={() => {
              setStatus("loading");
              setWanted(true);
            }}
          >
            <Box size={17} /> Ver la casa en 3D
          </button>
        )}
      </div>

      {visible3d && (
        <div className="house__panel">
          <label className="house__range">
            <span>
              <b>Armada</b>
              <b>Por partes</b>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={open}
              aria-label="Separar o armar la casa"
              aria-valuetext={open < 4 ? "Casa armada" : `Separada al ${open} por ciento`}
              onChange={(event) => {
                const value = Number(event.target.value);
                setOpen(value);
                setTouched(true);
                if (value < 4 && part) {
                  setPart(null);
                  sceneRef.current?.setFocus(null);
                }
                goTo(value / 100, 160);
              }}
            />
          </label>
          <div className="house__parts" role="group" aria-label="Partes de la casa">
            {parts.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={part === item.id}
                onClick={() => choosePart(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="house__text" aria-live="polite">
            {parts.find((item) => item.id === part)?.text ??
              "Mueve la barra para separar la casa o toca una parte para conocerla."}
          </p>
          <div className="house__finishes" role="group" aria-label="Acabados de ejemplo">
            <span>Acabados de ejemplo</span>
            <div>
              {finishes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={finish === item.id}
                  onClick={() => {
                    setFinish(item.id);
                    sceneRef.current?.setFinish(item.id);
                  }}
                >
                  <i style={{ background: item.color }} />
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <small>Casa ilustrativa. No corresponde a un modelo del catálogo.</small>
        </div>
      )}
    </div>
  );
}
