import { catalogModels, type CatalogFootprint, type CatalogModel } from "./catalog";

/** Elige un modelo en «Pruébala en tu terreno» desde el catálogo. */
export const tryOnLotEvent = "concrebox-try-on-lot";

export type LotModel = CatalogModel & { footprint: CatalogFootprint };
export type Lot = { width: number; depth: number; margin: number };

export const lotLimits = { min: 5, max: 60, maxMargin: 6 };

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
