import { catalogModels, type CatalogFootprint, type CatalogModel } from "./catalog";

/** Elige un modelo en «Pruébala en tu terreno» desde el catálogo. */
export const tryOnLotEvent = "concrebox-try-on-lot";

export type LotModel = CatalogModel & { footprint: CatalogFootprint };
export type Lot = { width: number; depth: number; margin: number };

export const lotLimits = { min: 5, max: 100, maxMargin: 6, maxGap: 10, maxHouses: 20 };

/** Sale del catálogo: un modelo nuevo con medidas aparece solo, y uno eliminado desaparece. */
export const lotModels = catalogModels.filter((model): model is LotModel => Boolean(model.footprint));

/** Medidas de la casa sobre el terreno, según hacia dónde mira. */
export function houseSize({ footprint }: LotModel, turned: boolean) {
  return turned
    ? { width: footprint.depth, depth: footprint.width }
    : { width: footprint.width, depth: footprint.depth };
}

export function fits(model: LotModel, lot: Lot, turned: boolean) {
  const size = houseSize(model, turned);
  const slack = 1e-6;
  return (
    size.width <= lot.width - lot.margin * 2 + slack &&
    size.depth <= lot.depth - lot.margin * 2 + slack
  );
}

export const fitsSomehow = (model: LotModel, lot: Lot) => fits(model, lot, false) || fits(model, lot, true);

/** Terreno más pequeño, en metros enteros, donde entra la casa sin girarla. */
export function lotFor(model: LotModel, margin: number): Lot {
  const whole = (value: number) => Math.min(Math.max(Math.ceil(value + margin * 2 - 1e-6), lotLimits.min), lotLimits.max);
  return { width: whole(model.footprint.width), depth: whole(model.footprint.depth), margin };
}

const number = new Intl.NumberFormat("es-PA", { maximumFractionDigits: 2 });
export const meters = (value: number) => number.format(value);

/** Lugar de una casa como proporción del espacio libre: al cambiar el terreno, sigue adentro. */
export type Spot = { x: number; y: number };
/** Casa ya acomodada: `x` e `y` son su centro, en metros. */
export type Placed = { model: LotModel; turned: boolean; x: number; y: number; width: number; depth: number };

const slack = 1e-6;
const within = (value: number, min: number, max: number) => Math.min(Math.max(value, min), Math.max(min, max));

const room = (size: { width: number; depth: number }, lot: Lot) => ({
  x: lot.width - lot.margin * 2 - size.width,
  y: lot.depth - lot.margin * 2 - size.depth,
});

export function toSpot(house: Omit<Placed, "model" | "turned">, lot: Lot): Spot {
  const free = room(house, lot);
  return {
    x: free.x > 0.01 ? within((house.x - lot.margin - house.width / 2) / free.x, 0, 1) : 0.5,
    y: free.y > 0.01 ? within((house.y - lot.margin - house.depth / 2) / free.y, 0, 1) : 0.5,
  };
}

/** Lugar libre más cercano a `spot` sin encimar otra casa. Con `rows`, el primero libre por filas. */
function placeFacing(
  model: LotModel,
  turned: boolean,
  lot: Lot,
  gap: number,
  others: Placed[],
  spot: Spot,
  rows = false,
): Placed | null {
  const size = houseSize(model, turned);
  const free = room(size, lot);
  if (free.x < -slack || free.y < -slack) return null;
  const min = { x: lot.margin + size.width / 2, y: lot.margin + size.depth / 2 };
  const max = { x: min.x + Math.max(free.x, 0), y: min.y + Math.max(free.y, 0) };
  const goal = { x: min.x + (max.x - min.x) * spot.x, y: min.y + (max.y - min.y) * spot.y };
  const open = (x: number, y: number) =>
    others.every(
      (other) =>
        Math.abs(x - other.x) >= (size.width + other.width) / 2 + gap - slack ||
        Math.abs(y - other.y) >= (size.depth + other.depth) / 2 + gap - slack,
    );
  if (!rows && open(goal.x, goal.y)) return { model, turned, ...goal, ...size };

  // El punto libre más cercano siempre queda en el borde del terreno o pegado a otra casa.
  const xs = [min.x, max.x, goal.x];
  const ys = [min.y, max.y, goal.y];
  for (const other of others) {
    const x = (size.width + other.width) / 2 + gap;
    const y = (size.depth + other.depth) / 2 + gap;
    xs.push(other.x - x, other.x + x);
    ys.push(other.y - y, other.y + y);
  }
  const score = (x: number, y: number) => (rows ? y * 1000 + x : (x - goal.x) ** 2 + (y - goal.y) ** 2);
  let best: { x: number; y: number; score: number } | null = null;
  for (const x of xs) {
    if (x < min.x - slack || x > max.x + slack) continue;
    for (const y of ys) {
      if (y < min.y - slack || y > max.y + slack) continue;
      const value = score(x, y);
      if ((!best || value < best.score) && open(x, y)) best = { x, y, score: value };
    }
  }
  return best && { model, turned, x: best.x, y: best.y, ...size };
}

/** Pone una casa sin encimarla; si no cabe como mira, prueba girada. */
export function place(model: LotModel, turned: boolean, lot: Lot, gap: number, others: Placed[], spot: Spot) {
  return (
    placeFacing(model, turned, lot, gap, others, spot) ?? placeFacing(model, !turned, lot, gap, others, spot)
  );
}

export const turnInPlace = (house: Placed, lot: Lot, gap: number, others: Placed[]) =>
  placeFacing(house.model, !house.turned, lot, gap, others, toSpot(house, lot));

/** Acomoda todas las casas en filas y centra el grupo. Devuelve `null` si no caben. */
export function inRows(houses: { model: LotModel; turned: boolean }[], lot: Lot, gap: number): Placed[] | null {
  const area = houses.reduce((sum, { model }) => sum + model.footprint.width * model.footprint.depth, 0);
  if (area > (lot.width - lot.margin * 2) * (lot.depth - lot.margin * 2) + slack) return null;

  const attempt = (facing: (house: { model: LotModel; turned: boolean }) => boolean) => {
    const order = houses
      .map((house, index) => ({ index, model: house.model, turned: facing(house) }))
      .sort((a, b) => houseSize(b.model, b.turned).depth - houseSize(a.model, a.turned).depth);
    const done: Placed[] = [];
    const result: Placed[] = [];
    for (const { index, model, turned } of order) {
      const corner = { x: 0, y: 0 };
      const next =
        placeFacing(model, turned, lot, gap, done, corner, true) ??
        placeFacing(model, !turned, lot, gap, done, corner, true);
      if (!next) return null;
      done.push(next);
      result[index] = next;
    }
    const right = Math.max(...done.map((house) => house.x + house.width / 2));
    const bottom = Math.max(...done.map((house) => house.y + house.depth / 2));
    const x = (lot.width - lot.margin - right) / 2;
    const y = (lot.depth - lot.margin - bottom) / 2;
    return result.map((house) => ({ ...house, x: house.x + x, y: house.y + y }));
  };
  return attempt((house) => house.turned) ?? attempt(() => false) ?? attempt(() => true);
}
