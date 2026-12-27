"use client";

import Image from "next/image";
import { ArrowRight, Expand, Move, RotateCw } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { openModelEvent } from "@/data/asistente";
import { catalogModels } from "@/data/catalog";
import {
  fits,
  fitsSomehow,
  houseSize,
  lotFor,
  lotLimits,
  lotModels,
  meters,
  tryOnLotEvent,
  type Lot,
  type LotModel,
} from "@/data/terreno";
import { Reveal } from "./Reveal";

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

function Measure({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const typed = Number.parseFloat(draft.replace(",", "."));
    if (Number.isFinite(typed)) onChange(clamp(typed, min, max));
    setDraft(null);
  };

  return (
    <div className="lot-measure">
      <label htmlFor={id}>{label}</label>
      <span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={draft ?? String(value)}
          onChange={(event) => {
            const text = event.target.value.replace(/[^\d.,]/g, "").slice(0, 5);
            setDraft(text);
            const typed = Number.parseFloat(text.replace(",", "."));
            if (typed >= min && typed <= max) onChange(typed);
          }}
          onBlur={commit}
          onKeyDown={(event) => event.key === "Enter" && commit()}
        />
        m
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={`${label}, en metros`}
        style={{ "--value": value, "--min": min, "--max": max } as React.CSSProperties}
        onChange={(event) => {
          setDraft(null);
          onChange(Number(event.target.value));
        }}
      />
    </div>
  );
}

function LotMap({
  lot,
  model,
  turned,
  position,
  onMove,
}: {
  lot: Lot;
  model: LotModel | null;
  turned: boolean;
  position: { x: number; y: number };
  onMove: (x: number, y: number) => void;
}) {
  const id = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const grab = useRef<{ x: number; y: number } | null>(null);
  const size = Math.max(lot.width, lot.depth);
  const pad = size * 0.13;
  const text = size * 0.036;
  const line = size * 0.0035;
  const house = model ? houseSize(model, turned) : null;
  const plan = model?.images.find((image) => image.label === "Plano");
  const crop = model?.footprint.planCrop;

  const toLot = (event: React.PointerEvent) => {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return null;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: point.x, y: point.y };
  };

  return (
    <svg
      ref={svgRef}
      className="lot-map"
      viewBox={`${-pad} ${-pad * 0.9} ${lot.width + pad * 2} ${lot.depth + pad * 2.1}`}
      role="group"
      aria-label={`Terreno de ${meters(lot.width)} por ${meters(lot.depth)} metros visto desde arriba`}
    >
      <defs>
        <pattern id={`${id}-grid`} width="1" height="1" patternUnits="userSpaceOnUse">
          <path d="M1 0H0V1" fill="none" stroke="#fff" strokeOpacity=".13" strokeWidth={line * 0.7} />
        </pattern>
        <pattern id={`${id}-five`} width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M5 0H0V5" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth={line} />
        </pattern>
        <linearGradient id={`${id}-grass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5d7a48" />
          <stop offset="1" stopColor="#3f5a35" />
        </linearGradient>
      </defs>

      <rect width={lot.width} height={lot.depth} rx={size * 0.006} fill={`url(#${id}-grass)`} />
      <rect width={lot.width} height={lot.depth} fill={`url(#${id}-grid)`} />
      <rect width={lot.width} height={lot.depth} fill={`url(#${id}-five)`} />
      {lot.margin > 0 && lot.width > lot.margin * 2 && lot.depth > lot.margin * 2 && (
        <rect
          x={lot.margin}
          y={lot.margin}
          width={lot.width - lot.margin * 2}
          height={lot.depth - lot.margin * 2}
          fill="none"
          stroke="#f3dc9f"
          strokeWidth={line * 1.3}
          strokeDasharray={`${size * 0.015} ${size * 0.011}`}
        />
      )}
      <rect width={lot.width} height={lot.depth} rx={size * 0.006} fill="none" stroke="#dfbc69" strokeWidth={line * 2} />

      <g className="lot-map__dims" fontSize={text}>
        <text x={lot.width / 2} y={-pad * 0.3} textAnchor="middle">
          {meters(lot.width)} m
        </text>
        <text transform={`translate(${-pad * 0.35} ${lot.depth / 2}) rotate(-90)`} textAnchor="middle">
          {meters(lot.depth)} m
        </text>
        <text x={lot.width / 2} y={lot.depth + pad * 0.62} textAnchor="middle" className="lot-map__street">
          Frente del terreno
        </text>
      </g>

      {model && house && (
        <g
          className="lot-map__house"
          style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
          role="button"
          tabIndex={0}
          aria-label={`${model.name} en el terreno. Muévela con las flechas del teclado.`}
          onPointerDown={(event) => {
            const point = toLot(event);
            if (!point) return;
            grab.current = { x: point.x - position.x, y: point.y - position.y };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            const point = grab.current && toLot(event);
            if (point && grab.current) onMove(point.x - grab.current.x, point.y - grab.current.y);
          }}
          onPointerUp={() => (grab.current = null)}
          onPointerCancel={() => (grab.current = null)}
          onKeyDown={(event) => {
            const moves: Record<string, [number, number]> = {
              ArrowLeft: [-0.5, 0],
              ArrowRight: [0.5, 0],
              ArrowUp: [0, -0.5],
              ArrowDown: [0, 0.5],
            };
            const move = moves[event.key];
            if (!move) return;
            event.preventDefault();
            onMove(position.x + move[0], position.y + move[1]);
          }}
        >
          <rect
            className="lot-map__shadow"
            x={-house.width / 2 + size * 0.008}
            y={-house.depth / 2 + size * 0.012}
            width={house.width}
            height={house.depth}
          />
          <g transform={turned ? "rotate(90)" : undefined}>
            <svg
              x={-model.footprint.width / 2}
              y={-model.footprint.depth / 2}
              width={model.footprint.width}
              height={model.footprint.depth}
              viewBox={crop ? `${crop[0]} ${crop[1]} ${crop[2] - crop[0]} ${crop[3] - crop[1]}` : "0 0 1 1"}
              preserveAspectRatio="none"
            >
              <rect width="1" height="1" fill="#f6f3ec" />
              {plan && crop && <image href={plan.src} width="1" height="1" preserveAspectRatio="none" />}
            </svg>
          </g>
          <rect
            className="lot-map__edge"
            x={-house.width / 2}
            y={-house.depth / 2}
            width={house.width}
            height={house.depth}
            strokeWidth={line * 2.4}
          />
        </g>
      )}
    </svg>
  );
}

export function LotPlanner() {
  const [lot, setLot] = useState<Lot>({ width: 15, depth: 20, margin: 1.5 });
  const [chosenId, setChosenId] = useState<number | null>(null);
  const [turnedWish, setTurned] = useState(false);
  const [spot, setSpot] = useState({ x: 0.5, y: 0.5 });

  const fitting = lotModels.filter((model) => fitsSomehow(model, lot));
  const chosen = lotModels.find((model) => model.id === chosenId) ?? null;
  const largest = fitting.reduce<LotModel | null>(
    (best, model) =>
      !best || model.footprint.width * model.footprint.depth > best.footprint.width * best.footprint.depth
        ? model
        : best,
    null,
  );
  const selected = chosen ?? largest;
  const placed = selected && fitsSomehow(selected, lot) ? selected : null;
  const turned = placed ? (fits(placed, lot, turnedWish) ? turnedWish : !turnedWish) : false;
  const canTurn = placed ? fits(placed, lot, !turned) : false;
  const house = placed ? houseSize(placed, turned) : null;

  // El lugar se guarda como proporción del espacio libre: al cambiar el terreno, la casa sigue adentro.
  const room = house
    ? { x: lot.width - lot.margin * 2 - house.width, y: lot.depth - lot.margin * 2 - house.depth }
    : { x: 0, y: 0 };
  const position = house
    ? {
        x: lot.margin + house.width / 2 + Math.max(room.x, 0) * spot.x,
        y: lot.margin + house.depth / 2 + Math.max(room.y, 0) * spot.y,
      }
    : { x: 0, y: 0 };
  const move = (x: number, y: number) => {
    if (!house) return;
    setSpot({
      x: room.x > 0.01 ? clamp((x - lot.margin - house.width / 2) / room.x, 0, 1) : 0.5,
      y: room.y > 0.01 ? clamp((y - lot.margin - house.depth / 2) / room.y, 0, 1) : 0.5,
    });
  };

  useEffect(() => {
    const onTry = (event: Event) => {
      const id = (event as CustomEvent<number>).detail;
      if (!lotModels.some((model) => model.id === id)) return;
      setChosenId(id);
      const section = document.getElementById("terreno");
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      section?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
      section?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    };
    window.addEventListener(tryOnLotEvent, onTry);
    return () => window.removeEventListener(tryOnLotEvent, onTry);
  }, []);

  if (!lotModels.length) return null;

  const about = placed
    ? `Hola, usé «Pruébala en tu terreno» en la página de CONCREBOX. Mi terreno mide ${meters(lot.width)} m de frente por ${meters(lot.depth)} m de fondo y me interesa ${placed.name} (${placed.area}${placed.price ? `, ${placed.price}` : ""}). ¿Me ayudan a confirmar si es viable?`
    : `Hola, usé «Pruébala en tu terreno» en la página de CONCREBOX. Mi terreno mide ${meters(lot.width)} m de frente por ${meters(lot.depth)} m de fondo y quiero un diseño a la medida.`;
  const need = selected ? lotFor(selected, lot.margin) : null;

  return (
    <section id="terreno" className="lot section section--light">
      <div className="container">
        <Reveal className="section-heading">
          <span className="eyebrow">
            <span />
            Tu terreno, a escala
          </span>
          <h2 tabIndex={-1}>Pruébala en tu terreno</h2>
          <p>Escribe cuánto mide tu terreno, mira qué casas caben y acomódalas a tu gusto.</p>
        </Reveal>

        <div className="lot__grid">
          <div className="lot__board">
            <LotMap lot={lot} model={placed} turned={turned} position={position} onMove={move} />
            {placed ? (
              <div className="lot__tools">
                <span>
                  <Move size={15} aria-hidden="true" /> Arrastra la casa
                </span>
                <button type="button" disabled={!canTurn} onClick={() => setTurned(!turned)}>
                  <RotateCw size={16} /> {canTurn ? "Girar" : "Solo cabe así"}
                </button>
              </div>
            ) : (
              <div className="lot__empty">
                {selected && need ? (
                  <>
                    <strong>{selected.name} no cabe con ese espacio</strong>
                    <p>
                      Necesita un terreno de unos {need.width} × {need.depth} m, con {meters(lot.margin)} m libres
                      alrededor.
                    </p>
                    <button type="button" onClick={() => setLot(need)}>
                      Usar esa medida
                    </button>
                  </>
                ) : (
                  <>
                    <strong>Este terreno pide un diseño a la medida</strong>
                    <p>Prueba con otra medida o cuéntanos tu idea.</p>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="lot__side">
            <div className="lot__measures">
              <Measure
                label="Frente"
                value={lot.width}
                min={lotLimits.min}
                max={lotLimits.max}
                onChange={(width) => setLot({ ...lot, width })}
              />
              <Measure
                label="Fondo"
                value={lot.depth}
                min={lotLimits.min}
                max={lotLimits.max}
                onChange={(depth) => setLot({ ...lot, depth })}
              />
              <Measure
                label="Espacio libre alrededor"
                value={lot.margin}
                min={0}
                max={lotLimits.maxMargin}
                step={0.5}
                onChange={(margin) => setLot({ ...lot, margin })}
              />
            </div>

            <p className="lot__count" aria-live="polite">
              <strong>{fitting.length}</strong>{" "}
              {fitting.length === 1 ? "modelo cabe" : "modelos caben"} de {catalogModels.length}
            </p>
            {fitting.length > 0 && (
              <ul className="lot__models" aria-label="Modelos que caben en el terreno">
                {fitting.map((model) => (
                  <li key={model.id}>
                    <button
                      type="button"
                      aria-pressed={placed?.id === model.id}
                      onClick={() => setChosenId(model.id)}
                    >
                      <span className="lot__thumb">
                        <Image src={model.images[0].thumbnailSrc} alt="" fill sizes="92px" />
                      </span>
                      <span>
                        <b>{model.name}</b>
                        <small>
                          {model.footprint.approximate ? "Aprox. " : ""}
                          {meters(model.footprint.width)} × {meters(model.footprint.depth)} m
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {placed && (
              <div className="lot__result">
                <div>
                  <h3>{placed.name}</h3>
                  <p>{placed.area}</p>
                  {placed.price && <p>{placed.price}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent(openModelEvent, { detail: placed.id }))}
                >
                  Ver ficha <Expand size={14} />
                </button>
              </div>
            )}
            <a
              className="button button--gold lot__cta"
              href={`https://wa.me/50768272867?text=${encodeURIComponent(about)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {placed ? "Consultar por WhatsApp" : "Pedir un diseño a la medida"} <ArrowRight size={17} />
            </a>
            <p className="lot__note">
              Es una guía con las medidas de los planos, incluida la terraza. El acceso, la forma del terreno, los
              permisos y los retiros se confirman con CONCREBOX.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
