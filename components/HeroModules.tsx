"use client";

import Image from "next/image";
import { Maximize2, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { openModelEvent } from "@/data/asistente";
import { catalogModels } from "@/data/catalog";
import { HeroCopy, HeroFacts } from "./HeroCopy";

type Grid = { columns: number; rows: number; width: number; height: number };

const houses = catalogModels.map(({ id, name, area, price, images }) => ({ id, name, area, price, src: images[0].src }));
const ease = "cubic-bezier(0.22, 0.9, 0.24, 1)";

const load = async (src: string) => {
  const photo = new window.Image();
  photo.src = src;
  await photo.decode();
  return photo;
};

/** Pinta en cada módulo el pedazo de foto que le toca, con el mismo recorte que `object-fit: cover`. */
const paint = (faces: HTMLElement[], photo: HTMLImageElement, { columns, rows, width, height }: Grid) => {
  const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
  const w = photo.naturalWidth * scale;
  const h = photo.naturalHeight * scale;
  faces.forEach((face, index) => {
    const x = (index % columns) * (width / columns) + (w - width) / 2;
    const y = Math.floor(index / columns) * (height / rows) + (h - height) / 2;
    face.style.background = `url("${photo.currentSrc || photo.src}") ${-x}px ${-y}px / ${w}px ${h}px no-repeat`;
  });
};

const settle = (tile: HTMLElement) => {
  tile.style.transform = "";
  delete tile.dataset.up;
};

/**
 * Inicio: la foto de una casa del catálogo se arma por módulos y, al tocarla, los módulos giran y forman la siguiente.
 * Usa las fotos de `data/catalog.ts`, así que cambia sola con el catálogo.
 */
export function HeroModules() {
  const wallRef = useRef<HTMLDivElement>(null);
  const tilesRef = useRef<HTMLDivElement>(null);
  const busy = useRef(true);
  const lift = useRef({ x: 0, y: 0, power: 0, target: 0, frame: 0 });
  const [current, setCurrent] = useState(0);
  const [grid, setGrid] = useState({ columns: 0, rows: 0 });
  const painted = useRef("");

  const tiles = () => [...(tilesRef.current?.children ?? [])] as HTMLElement[];
  const measure = useCallback(
    (): Grid => ({ ...grid, width: wallRef.current?.clientWidth ?? 1, height: wallRef.current?.clientHeight ?? 1 }),
    [grid],
  );

  // Módulos casi cuadrados: menos en teléfono, para que siempre vaya fluido.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 1000px)");
    const pick = () => setGrid(wide.matches ? { columns: 8, rows: 6 } : { columns: 6, rows: 5 });
    pick();
    wide.addEventListener("change", pick);
    return () => wide.removeEventListener("change", pick);
  }, []);

  // Se arma una sola vez, al abrir.
  useEffect(() => {
    const wall = wallRef.current;
    if (!wall || !grid.columns) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      busy.current = false;
      return;
    }
    if (wall.dataset.ready) return;
    let cancelled = false;
    load(houses[0].src)
      .then(async (photo) => {
        if (cancelled) return;
        const size = measure();
        paint(tiles().map((tile) => tile.children[0] as HTMLElement), photo, size);
        wall.dataset.ready = "true";
        wall.dataset.moving = "true";
        const moves = tiles().map((tile, index) => {
          const x = (index % size.columns) - (size.columns - 1) / 2;
          const row = Math.floor(index / size.columns);
          return tile.animate(
            [
              { opacity: 0, transform: `translate3d(${x * 42}px, ${-150 - row * 14}px, 320px) rotateX(-58deg) rotateY(${x * 9}deg)` },
              { opacity: 1, offset: 0.35 },
              { opacity: 1, transform: "none" },
            ],
            // De abajo hacia arriba, como se construye.
            { duration: 950, delay: (size.rows - 1 - row) * 170 + Math.abs(x) * 45, easing: ease, fill: "backwards" },
          ).finished;
        });
        await Promise.allSettled(moves);
        delete wall.dataset.moving;
        busy.current = false;
        load(houses[1 % houses.length].src).catch(() => undefined);
      })
      .catch(() => {
        wall.dataset.ready = "true";
        busy.current = false;
      });
    return () => {
      cancelled = true;
    };
  }, [grid, measure]);

  const change = async (px = 0.5, py = 0.5) => {
    const wall = wallRef.current;
    if (!wall || busy.current) return;
    const next = (current + 1) % houses.length;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCurrent(next);
      return;
    }
    busy.current = true;
    try {
      const [front, back] = await Promise.all([load(houses[current].src), load(houses[next].src)]);
      const size = measure();
      const list = tiles();
      paint(list.map((tile) => tile.children[0] as HTMLElement), front, size);
      paint(list.map((tile) => tile.children[1] as HTMLElement), back, size);
      list.forEach(settle);
      delete wall.dataset.lifted;
      cancelAnimationFrame(lift.current.frame);
      lift.current = { x: 0, y: 0, power: 0, target: 0, frame: 0 };
      wall.dataset.moving = "true";
      // La onda sale del punto que se tocó.
      const moves = list.map((tile, index) => {
        const dx = ((index % size.columns) + 0.5) / size.columns - px;
        const dy = (Math.floor(index / size.columns) + 0.5) / size.rows - py;
        const away = Math.hypot(dx, dy * (size.height / size.width));
        const side = dx < 0 ? -1 : 1;
        return tile.animate(
          [
            { transform: "translateZ(0) rotateY(0deg)" },
            { transform: `translateZ(90px) rotateY(${side * 90}deg)`, offset: 0.45 },
            { transform: `translateZ(0) rotateY(${side * 180}deg)` },
          ],
          { duration: 820, delay: away * 760, easing: "cubic-bezier(0.45, 0.05, 0.25, 1)", fill: "both" },
        );
      });
      await Promise.allSettled(moves.map((move) => move.finished));
      setCurrent(next);
      paint(list.map((tile) => tile.children[0] as HTMLElement), back, size);
      painted.current = "";
      moves.forEach((move) => move.cancel());
      // La foto entera vuelve cuando ya está lista, sin parpadeo.
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      await wall.querySelector("img")?.decode().catch(() => undefined);
      delete wall.dataset.moving;
      load(houses[(next + 1) % houses.length].src).catch(() => undefined);
    } catch {
      setCurrent(next);
      delete wall.dataset.moving;
    }
    busy.current = false;
  };

  // Los módulos cercanos al dedo o al mouse se levantan.
  const raise = () => {
    const state = lift.current;
    const wall = wallRef.current;
    if (!wall || wall.dataset.moving) {
      state.frame = 0;
      return;
    }
    state.power += (state.target - state.power) * 0.16;
    const rest = state.target === 0 && state.power < 0.01;
    const { columns, rows, width, height } = measure();
    tiles().forEach((tile, index) => {
      const dx = (((index % columns) + 0.5) / columns) * width - state.x;
      const dy = ((Math.floor(index / columns) + 0.5) / rows) * height - state.y;
      const near = Math.exp(-(dx * dx + dy * dy) / (width * width * 0.026)) * state.power;
      if (rest || near < 0.01) return settle(tile);
      tile.dataset.up = "true";
      tile.style.transform = `translateZ(${near * 64}px) rotateX(${(-dy / height) * near * 26}deg) rotateY(${(dx / width) * near * 26}deg)`;
    });
    wall.dataset.lifted = String(!rest);
    state.frame = rest ? 0 : requestAnimationFrame(raise);
  };
  const wake = () => {
    if (!lift.current.frame) lift.current.frame = requestAnimationFrame(raise);
  };
  const onMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (busy.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const box = event.currentTarget.getBoundingClientRect();
    // Si cambió la casa, el tamaño o la cuadrícula, se vuelven a pintar los módulos antes de levantarlos.
    const size = measure();
    const key = [houses[current].src, ...Object.values(size)].join("|");
    if (painted.current !== key) {
      const photo = event.currentTarget.parentElement?.querySelector("img");
      if (!photo?.complete || !photo.naturalWidth) return;
      paint(tiles().map((tile) => tile.children[0] as HTMLElement), photo, size);
      painted.current = key;
    }
    Object.assign(lift.current, { x: event.clientX - box.left, y: event.clientY - box.top, target: 1 });
    wake();
  };
  const onLeave = () => {
    lift.current.target = 0;
    wake();
  };
  useEffect(() => {
    const state = lift.current;
    return () => cancelAnimationFrame(state.frame);
  }, []);

  const house = houses[current];
  return (
    <section id="inicio" className="blocks">
      <div className="blocks__stage">
        <HeroCopy />
        <div className="blocks__side">
          <div className="blocks__wall" ref={wallRef}>
            <Image src={house.src} alt={`Fachada de ${house.name}`} fill priority draggable={false} sizes="(max-width: 999px) 100vw, 56vw" />
            <div
              className="blocks__tiles"
              ref={tilesRef}
              aria-hidden="true"
              style={{ gridTemplateColumns: `repeat(${grid.columns}, 1fr)`, gridTemplateRows: `repeat(${grid.rows}, 1fr)` }}
            >
              {Array.from({ length: grid.columns * grid.rows }, (_, index) => (
                <span key={index}>
                  <i />
                  <i />
                </span>
              ))}
            </div>
            <button
              type="button"
              className="blocks__touch"
              aria-label="Cambiar de casa"
              onClick={(event) => {
                const box = event.currentTarget.getBoundingClientRect();
                // Con el teclado no hay punto: la onda sale del centro.
                if (event.detail) change((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
                else change();
              }}
              onPointerDown={onMove}
              onPointerMove={onMove}
              onPointerUp={(event) => event.pointerType !== "mouse" && onLeave()}
              onPointerLeave={onLeave}
              onPointerCancel={onLeave}
            />
          </div>
          <div className="blocks__bar">
            <p aria-live="polite">
              <b>{house.name}</b>
              <span className="blocks__area">{house.area}</span>
              {house.price && <span>{house.price}</span>}
            </p>
            <button
              type="button"
              aria-label={`Ver la ficha de ${house.name}`}
              onClick={() => window.dispatchEvent(new CustomEvent(openModelEvent, { detail: house.id }))}
            >
              <Maximize2 size={19} aria-hidden="true" />
            </button>
            <button type="button" className="is-main" onClick={() => change()} aria-label="Ver otra casa">
              <RefreshCw size={19} aria-hidden="true" /> <span>Otra casa</span>
            </button>
          </div>
        </div>
      </div>
      <HeroFacts />
    </section>
  );
}
