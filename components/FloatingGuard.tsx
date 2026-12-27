"use client";

import { useEffect } from "react";

const floating = ".chat-launcher, .floating-whatsapp";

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

/** En escritorio, reduce los botones flotantes al margen de la página cuando su texto taparía contenido. */
export function FloatingGuard() {
  useEffect(() => {
    const root = document.documentElement;
    const desktop = window.matchMedia("(min-width: 1101px)");
    const places = new Map<string, DOMRect>();
    let timer = 0;
    let later = 0;
    let last = 0;

    const apply = (settled: boolean) => {
      if (!desktop.matches) {
        delete root.dataset.flotantes;
        return;
      }
      const compact = root.dataset.flotantes === "compact";
      if (!compact) {
        places.clear();
        document.querySelectorAll<HTMLElement>(floating).forEach((element) => {
          const { offsetLeft, offsetTop, offsetWidth, offsetHeight } = element;
          places.set(element.className, new DOMRect(offsetLeft - 6, offsetTop - 6, offsetWidth + 12, offsetHeight + 12));
        });
      }
      const busy = [...places.values()].some(isBusy);
      // Reducirse es inmediato; volver espera a que la página se detenga, para que no parpadeen.
      if (busy) root.dataset.flotantes = "compact";
      else if (settled) delete root.dataset.flotantes;
    };
    const check = () => {
      const now = performance.now();
      if (now - last > 90) {
        last = now;
        apply(false);
      }
      window.clearTimeout(timer);
      timer = window.setTimeout(() => apply(true), 260);
      // Otra revisión cuando los textos terminan de aparecer.
      window.clearTimeout(later);
      later = window.setTimeout(() => apply(true), 950);
    };
    const reset = () => {
      delete root.dataset.flotantes;
      check();
    };

    check();
    const size = new ResizeObserver(check);
    size.observe(document.body);
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", reset);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(later);
      size.disconnect();
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", reset);
      delete root.dataset.flotantes;
    };
  }, []);

  return null;
}
