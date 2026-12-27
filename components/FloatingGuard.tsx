"use client";

import { useEffect } from "react";

type Mode = "full" | "compact" | "peek";

const floating = ".chat-launcher, .floating-whatsapp";
const small = 49;

/** ¿Hay texto o un control bajo este rectángulo? Una foto o un botón que ocupa toda la foto no cuenta. */
function isBusy(area: DOMRect) {
  const range = document.createRange();
  const hits = (rect: DOMRect) =>
    rect.right > area.left && rect.left < area.right && rect.bottom > area.top && rect.top < area.bottom;

  // Baja solo por las ramas que tocan el área, así revisa pocos elementos en cada paso.
  const visit = (element: Element): boolean => {
    if (element.matches(floating) || element.matches("script, style, noscript")) return false;
    const rect = element.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && !hits(rect)) return false;
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") return false;
    if (style.position === "fixed" && style.opacity === "0") return false;
    if (element.matches(".lot-map")) return true;
    if (element.matches("a, button, input, select, textarea") && rect.height < 130 && hits(rect)) return true;
    for (const node of element.childNodes) {
      if (node instanceof Element) {
        if (visit(node)) return true;
      } else if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
        range.selectNodeContents(node);
        if ([...range.getClientRects()].some(hits)) return true;
      }
    }
    return false;
  };
  return visit(document.body);
}

/** Aparta los botones flotantes cuando tapan contenido: primero los reduce y luego los asoma en el borde. */
export function FloatingGuard() {
  useEffect(() => {
    const root = document.documentElement;
    const widths = new Map<Element, number>();
    const order: Mode[] = ["full", "compact", "peek"];
    let timer = 0;
    let last = 0;

    const pick = (): Mode => {
      const current = (root.dataset.flotantes as Mode) ?? "full";
      const buttons = [...document.querySelectorAll<HTMLElement>(floating)].map((element) => {
        if (current === "full") widths.set(element, element.offsetWidth);
        // offset* ignora el desplazamiento: es el lugar del botón cuando está a la vista.
        const right = element.offsetLeft + element.offsetWidth;
        return { element, right, top: element.offsetTop - 6, height: element.offsetHeight + 12 };
      });
      const free = (width: (element: Element) => number) =>
        buttons.every((b) => !isBusy(new DOMRect(b.right - width(b.element) - 6, b.top, width(b.element) + 6, b.height)));
      if (free((element) => widths.get(element) ?? small)) return "full";
      if (free(() => small)) return "compact";
      return "peek";
    };
    const apply = (settled: boolean) => {
      const next = pick();
      const current = (root.dataset.flotantes as Mode) ?? "full";
      // Apartarse es inmediato; volver espera a que la página se detenga, para que no parpadeen.
      if (settled || order.indexOf(next) > order.indexOf(current)) root.dataset.flotantes = next;
    };
    const check = () => {
      const now = performance.now();
      if (now - last > 90) {
        last = now;
        apply(false);
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => apply(true), 260);
    };

    check();
    const size = new ResizeObserver(check);
    size.observe(document.body);
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    document.addEventListener("click", check);
    return () => {
      window.clearTimeout(timer);
      size.disconnect();
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
      document.removeEventListener("click", check);
      delete root.dataset.flotantes;
    };
  }, []);

  return null;
}
