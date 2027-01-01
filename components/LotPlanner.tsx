"use client";

import Image from "next/image";
import { ArrowRight, Expand, LayoutGrid, Move, Plus, RotateCw, Trash2 } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { openModelEvent } from "@/data/asistente";
import { catalogModels } from "@/data/catalog";
import {
  fitsSomehow,
  inRows,
  lotFor,
  lotLimits,
  lotModels,
  meters,
  place,
  toSpot,
  tryOnLotEvent,
  turnInPlace,
  type Lot,
  type LotModel,
  type Placed,
  type Spot,
} from "@/data/terreno";
import { Reveal } from "./Reveal";
import { useNear } from "./useNear";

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

type House = { key: number; modelId: number | null; turned: boolean; spot: Spot };

function LotMap({
  lot,
  houses,
  selected,
  onSelect,
  onMove,
  onNudge,
}: {
  lot: Lot;
  houses: { key: number; number: number; placed: Placed }[];
  selected: number;
  onSelect: (key: number) => void;
  onMove: (key: number, x: number, y: number) => void;
  onNudge: (key: number, x: number, y: number) => void;
}) {
  const id = useId().replace(/:/g, "");
  const svgRef = useRef<SVGSVGElement>(null);
  const near = useNear(svgRef);
  const grab = useRef<{ key: number; x: number; y: number } | null>(null);
  const size = Math.max(lot.width, lot.depth);
  const pad = size * 0.13;
  const text = size * 0.036;
  const line = size * 0.0035;
  const finger = size * 0.13;
  const several = houses.length > 1;

  const toLot = (event: React.PointerEvent) => {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return null;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return { x: point.x, y: point.y };
  };
  const drag = (key: number, placed: Placed) => ({
    onPointerDown: (event: React.PointerEvent<SVGElement>) => {
      const point = toLot(event);
      if (!point || !event.isPrimary) return;
      onSelect(key);
      grab.current = { key, x: point.x - placed.x, y: point.y - placed.y };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: React.PointerEvent<SVGElement>) => {
      const held = grab.current;
      const point = held?.key === key && event.isPrimary ? toLot(event) : null;
      if (held && point) onMove(key, point.x - held.x, point.y - held.y);
    },
    onPointerUp: () => (grab.current = null),
    onPointerCancel: () => (grab.current = null),
  });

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
      {size <= 45 && <rect width={lot.width} height={lot.depth} fill={`url(#${id}-grid)`} />}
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

      {/* En un terreno grande la casa se ve pequeña: esta zona invisible la hace fácil de tocar. */}
      {houses.map(({ key, placed }) => {
        const width = Math.max(placed.width, finger);
        const depth = Math.max(placed.depth, finger);
        return (
          <rect
            key={key}
            className="lot-map__hit"
            x={placed.x - width / 2}
            y={placed.y - depth / 2}
            width={width}
            height={depth}
            {...drag(key, placed)}
          />
        );
      })}

      {houses.map(({ key, number, placed }) => {
        const { model, turned, x, y, width, depth } = placed;
        const plan = model.images.find((image) => image.label === "Plano");
        const crop = model.footprint.planCrop;
        const tag = Math.min(size * 0.034, Math.min(width, depth) * 0.36);
        return (
          <g
            key={key}
            className="lot-map__house"
            style={{ transform: `translate(${x}px, ${y}px)` }}
            role="button"
            tabIndex={0}
            aria-pressed={several ? key === selected : undefined}
            aria-label={`${several ? `Casa ${number}, ` : ""}${model.name} en el terreno. Muévela con las flechas del teclado.`}
            {...drag(key, placed)}
            onFocus={() => onSelect(key)}
            onKeyDown={(event) => {
              const moves: Record<string, [number, number]> = {
                ArrowLeft: [-1, 0],
                ArrowRight: [1, 0],
                ArrowUp: [0, -1],
                ArrowDown: [0, 1],
              };
              const move = moves[event.key];
              if (!move) return;
              event.preventDefault();
              onNudge(key, move[0], move[1]);
            }}
          >
            <g className="lot-map__pop">
              <rect
                className="lot-map__shadow"
                x={-width / 2 + size * 0.008}
                y={-depth / 2 + size * 0.012}
                width={width}
                height={depth}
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
                  {near && plan && crop && <image href={plan.src} width="1" height="1" preserveAspectRatio="none" />}
                </svg>
              </g>
              <rect
                className="lot-map__edge"
                x={-width / 2}
                y={-depth / 2}
                width={width}
                height={depth}
                strokeWidth={line * (several && key === selected ? 3.4 : 2.4)}
              />
              {several && (
                <g className="lot-map__tag">
                  <circle r={tag} strokeWidth={line} />
                  <text fontSize={tag * 1.15} textAnchor="middle" dy=".35em">
                    {number}
                  </text>
                </g>
              )}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

const byId = (id: number | null) => lotModels.find((model) => model.id === id) ?? null;
const area = (model: LotModel) => model.footprint.width * model.footprint.depth;
const largestOf = (models: LotModel[]) =>
  models.reduce<LotModel | null>((best, model) => (!best || area(model) > area(best) ? model : best), null);
const isPlaced = (house: Placed | null): house is Placed => house !== null;

export function LotPlanner() {
  const [lot, setLot] = useState<Lot>({ width: 15, depth: 20, margin: 1.5 });
  const [gap, setGap] = useState(2);
  const [houses, setHouses] = useState<House[]>([{ key: 1, modelId: null, turned: false, spot: { x: 0.5, y: 0.5 } }]);
  const [selectedKey, setSelectedKey] = useState(1);
  const [notice, setNotice] = useState("");
  const several = houses.length > 1;

  // La primera casa empieza con el modelo más grande que cabe, hasta que la persona elige.
  const largest = useMemo(() => largestOf(lotModels.filter((model) => fitsSomehow(model, lot))), [lot]);
  const layout = useMemo(() => {
    const done: (Placed | null)[] = [];
    for (const house of houses) {
      const model = byId(house.modelId) ?? largest;
      done.push(model && place(model, house.turned, lot, gap, done.filter(isPlaced), house.spot));
    }
    return done;
  }, [houses, lot, gap, largest]);

  const index = Math.max(houses.findIndex((house) => house.key === selectedKey), 0);
  const placed = layout[index];
  const selected = byId(houses[index].modelId) ?? largest;
  const inside = layout.filter(isPlaced);
  const outside = houses.length - inside.length;

  /** Guarda el resultado de acomodar: cada casa queda donde se ve. */
  const settle = (next: (Placed | null)[], list = houses) =>
    list.map((house, i) => {
      const spot = next[i];
      return spot ? { ...house, turned: spot.turned, spot: toSpot(spot, lot) } : house;
    });
  const without = (skip: number) => layout.filter((house, i): house is Placed => i !== skip && isPlaced(house));

  // Modelos que caben en el lugar de la casa elegida, con las demás ya puestas.
  const othersKey = JSON.stringify(
    layout.map((house, i) => (i === index || !house ? null : [house.model.id, house.turned, house.x, house.y])),
  );
  const fitting = useMemo(() => {
    const others = (JSON.parse(othersKey) as ([number, boolean, number, number] | null)[]).flatMap((item) => {
      const model = item && byId(item[0]);
      if (!item || !model) return [];
      const { width, depth } = model.footprint;
      return [{ model, turned: item[1], x: item[2], y: item[3], width: item[1] ? depth : width, depth: item[1] ? width : depth }];
    });
    return lotModels.filter(
      (model) =>
        fitsSomehow(model, lot) &&
        (!others.length ||
          place(model, false, lot, gap, others, { x: 0.5, y: 0.5 }) ||
          inRows([...others, { model, turned: false }], lot, gap)),
    );
  }, [othersKey, lot, gap]);

  const move = (key: number, x: number, y: number) => {
    const i = houses.findIndex((house) => house.key === key);
    const house = layout[i];
    if (!house) return;
    const next = [...layout];
    next[i] = place(house.model, house.turned, lot, gap, without(i), toSpot({ ...house, x, y }, lot)) ?? house;
    setHouses(settle(next));
  };

  /** Flechas del teclado: medio metro, o hasta pasar al otro lado de la casa que estorba. */
  const nudge = (key: number, dx: number, dy: number) => {
    const i = houses.findIndex((house) => house.key === key);
    const house = layout[i];
    if (!house) return;
    const others = without(i);
    for (let step = 0.5; step <= Math.max(lot.width, lot.depth); step += 0.5) {
      const goal = toSpot({ ...house, x: house.x + dx * step, y: house.y + dy * step }, lot);
      const next = place(house.model, house.turned, lot, gap, others, goal);
      if (next && (next.x - house.x) * dx + (next.y - house.y) * dy > 0.01) {
        return setHouses(settle(layout.map((item, j) => (j === i ? next : item))));
      }
    }
  };

  const choose = (model: LotModel) => {
    setNotice("");
    const list = houses.map((house, i) => (i === index ? { ...house, modelId: model.id } : house));
    const spot = placed ? toSpot(placed, lot) : houses[index].spot;
    const next = [...layout];
    next[index] = place(model, houses[index].turned, lot, gap, without(index), spot);
    if (next[index] || !several) return setHouses(settle(next, list));
    const rows = inRows([...without(index), { model, turned: false }], lot, gap);
    if (!rows) return setHouses(list);
    let taken = 0;
    setHouses(settle(layout.map((house, i) => (i === index ? rows[rows.length - 1] : house && rows[taken++])), list));
  };

  const add = (wanted: LotModel) => {
    const key = Math.max(...houses.map((house) => house.key)) + 1;
    const near = placed ? toSpot(placed, lot) : { x: 0.5, y: 0.5 };
    // Primero junto a la elegida; si no hay lugar, se acomodan todas en filas; si no, un modelo más pequeño.
    const smaller = lotModels.filter((model) => area(model) < area(wanted)).sort((a, b) => area(b) - area(a));
    for (const model of [wanted, ...smaller]) {
      const beside = place(model, placed?.turned ?? false, lot, gap, inside, near);
      const rows = beside ? null : inRows([...inside, { model, turned: placed?.turned ?? false }], lot, gap);
      const last = beside ?? rows?.[rows.length - 1];
      if (!last) continue;
      let taken = 0;
      const next = layout.map((house) => house && (rows ? rows[taken++] : house));
      const list = houses.map((house, i) => ({ ...house, modelId: house.modelId ?? layout[i]?.model.id ?? null }));
      setHouses(settle([...next, last], [...list, { key, modelId: model.id, turned: last.turned, spot: near }]));
      setSelectedKey(key);
      setNotice(model.id === wanted.id ? "" : `Otra ${wanted.name} no cabía, así que agregamos ${model.name}.`);
      return;
    }
    setNotice("Ya no cabe otra casa. Amplía el terreno, deja menos espacio entre casas o quita una.");
  };

  const remove = () => {
    const next = settle(layout).filter((_, i) => i !== index);
    setHouses(next);
    setSelectedKey(next[Math.min(index, next.length - 1)].key);
    setNotice("");
  };

  const turned = placed ? turnInPlace(placed, lot, gap, without(index)) : null;
  const turn = () => turned && setHouses(settle(layout.map((house, i) => (i === index ? turned : house))));
  const tidy = () => {
    const rows = inRows(inside, lot, gap);
    if (!rows) return setNotice("Así están lo mejor acomodadas que se puede en este terreno.");
    let taken = 0;
    setHouses(settle(layout.map((house) => house && rows[taken++])));
    setNotice("");
  };

  const addFromCatalog = useRef<(model: LotModel) => void>(() => {});
  useEffect(() => {
    addFromCatalog.current = (model) => {
      // Con una sola casa se cambia el modelo; si ya arma un conjunto, se suma.
      if (!several) return choose(model);
      if (houses.length < lotLimits.maxHouses) add(model);
      else choose(model);
    };
  });
  useEffect(() => {
    const onTry = (event: Event) => {
      const model = byId((event as CustomEvent<number>).detail);
      if (!model) return;
      addFromCatalog.current(model);
      const section = document.getElementById("terreno");
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      section?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
      section?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
    };
    window.addEventListener(tryOnLotEvent, onTry);
    return () => window.removeEventListener(tryOnLotEvent, onTry);
  }, []);

  if (!lotModels.length) return null;

  const groups = [...new Set(inside.map((house) => house.model))].map((model) => ({
    model,
    count: inside.filter((house) => house.model === model).length,
  }));
  const intro = `Hola, usé «Pruébala en tu terreno» en la página de CONCREBOX. Mi terreno mide ${meters(lot.width)} m de frente por ${meters(lot.depth)} m de fondo`;
  const detail = (model: LotModel) => [model.area, model.price].filter(Boolean).join(", ");
  const about = !inside.length
    ? `${intro} y quiero un diseño a la medida.`
    : inside.length === 1
      ? `${intro} y me interesa ${inside[0].model.name} (${detail(inside[0].model)}). ¿Me ayudan a confirmar si es viable?`
      : `${intro} y quiero poner ${inside.length} casas:\n${groups
          .map(({ model, count }) => `• ${count} × ${model.name} (${detail(model)}${count > 1 && model.price ? " cada una" : ""})`)
          .join("\n")}\nDejé ${meters(lot.margin)} m libres alrededor y ${meters(gap)} m entre casas. ¿Me ayudan a confirmar si es viable?`;
  const need = selected ? lotFor(selected, lot.margin) : null;
  const needFits = selected && need ? fitsSomehow(selected, need) : false;
  const used = inside.reduce((sum, house) => sum + area(house.model), 0);
  const whole = lot.width * lot.depth;

  return (
    <section id="terreno" className="lot section section--light">
      <div className="container">
        <Reveal className="section-heading">
          <span className="eyebrow">
            <span />
            Tu terreno, a escala
          </span>
          <h2 tabIndex={-1}>Pruébala en tu terreno</h2>
          <p>Escribe cuánto mide tu terreno, mira qué casas caben y acomoda una o varias a tu gusto.</p>
        </Reveal>

        <div className="lot__grid">
          <div className="lot__board">
            <LotMap
              lot={lot}
              houses={houses.flatMap(({ key }, i) => {
                const house = layout[i];
                return house ? [{ key, number: i + 1, placed: house }] : [];
              })}
              selected={houses[index].key}
              onSelect={setSelectedKey}
              onMove={move}
              onNudge={nudge}
            />
            {inside.length > 0 || several ? (
              <>
                <div className="lot__tools">
                  <span>
                    <Move size={15} aria-hidden="true" /> {several ? `Casa ${index + 1}` : "Arrastra la casa"}
                  </span>
                  <div className="lot__actions">
                    <button type="button" disabled={!turned} onClick={turn}>
                      <RotateCw size={16} /> {turned || several ? "Girar" : "Solo cabe así"}
                    </button>
                    {several && (
                      <>
                        <button type="button" onClick={tidy}>
                          <LayoutGrid size={16} /> Ordenar
                        </button>
                        <button type="button" onClick={remove} aria-label={`Quitar la casa ${index + 1}`}>
                          <Trash2 size={16} /> Quitar
                        </button>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    className="lot__add"
                    disabled={houses.length >= lotLimits.maxHouses || !selected}
                    onClick={() => selected && add(selected)}
                  >
                    <Plus size={18} />{" "}
                    {houses.length >= lotLimits.maxHouses ? `Máximo ${lotLimits.maxHouses} casas` : "Agregar otra casa"}
                  </button>
                </div>
                <p className="lot__notice" role="status">
                  {outside > 0
                    ? `${outside === 1 ? "Una casa no cabe" : `${outside} casas no caben`} con ese espacio. Amplía el terreno, deja menos espacio entre casas o quita ${outside === 1 ? "esa casa" : "algunas"}.`
                    : notice}
                </p>
              </>
            ) : (
              <div className="lot__empty">
                {selected && need ? (
                  <>
                    <strong>{selected.name} no cabe con ese espacio</strong>
                    <p>
                      Necesita un terreno de unos {need.width} × {need.depth} m, con {meters(lot.margin)} m libres
                      alrededor.
                    </p>
                    {needFits && (
                      <button type="button" onClick={() => setLot(need)}>
                        Usar esa medida
                      </button>
                    )}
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
              {several && (
                <Measure
                  label="Espacio entre casas"
                  value={gap}
                  min={0}
                  max={lotLimits.maxGap}
                  step={0.5}
                  onChange={setGap}
                />
              )}
            </div>

            <p className="lot__count" aria-live="polite">
              <strong>{fitting.length}</strong>{" "}
              {fitting.length === 1 ? "modelo cabe" : "modelos caben"}{" "}
              {several ? `como casa ${index + 1}` : `de ${catalogModels.length}`}
            </p>
            {fitting.length > 0 && (
              <ul
                className="lot__models"
                aria-label={several ? `Modelos para la casa ${index + 1}` : "Modelos que caben en el terreno"}
              >
                {fitting.map((model) => (
                  <li key={model.id}>
                    <button type="button" aria-pressed={placed?.model.id === model.id} onClick={() => choose(model)}>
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

            {several && (
              <>
                <ol className="lot__houses" aria-label="Casas en tu terreno">
                  {houses.map((house, i) => {
                    const model = byId(house.modelId) ?? largest;
                    return (
                      <li key={house.key}>
                        <button type="button" aria-pressed={i === index} onClick={() => setSelectedKey(house.key)}>
                          <i>{i + 1}</i>
                          <b>{model?.name}</b>
                          <small>
                            {layout[i] && model
                              ? `${meters(model.footprint.width)} × ${meters(model.footprint.depth)} m`
                              : "No cabe"}
                          </small>
                        </button>
                      </li>
                    );
                  })}
                </ol>
                <p className="lot__total">
                  {inside.length === 1 ? "La casa ocupa" : `Las ${inside.length} casas ocupan`} {meters(Math.round(used))} m²
                  de los {meters(Math.round(whole))} m² del terreno.
                </p>
              </>
            )}

            {placed && (
              <div className="lot__result">
                <div>
                  <h3>{placed.model.name}</h3>
                  <p>{placed.model.area}</p>
                  {placed.model.price && <p>{placed.model.price}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent(openModelEvent, { detail: placed.model.id }))}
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
              {inside.length > 1
                ? `Consultar las ${inside.length} casas por WhatsApp`
                : inside.length
                  ? "Consultar por WhatsApp"
                  : "Pedir un diseño a la medida"}{" "}
              <ArrowRight size={17} />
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
