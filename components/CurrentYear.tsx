"use client";
import { useSyncExternalStore } from "react";

const never = () => () => {};

/** Año en curso. El HTML sale con 2026 y el navegador pone el año real al abrir la página. */
export default function CurrentYear() {
  return <>{useSyncExternalStore(never, () => new Date().getFullYear(), () => 2026)}</>;
}
