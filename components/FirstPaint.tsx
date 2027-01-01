"use client";

import { useEffect } from "react";

/**
 * `theme-init.js` marca la página al abrir para que el navegador pinte primero lo que se ve.
 * Después de cargar se preparan las demás secciones, una por una, y la página queda completa.
 */
export function FirstPaint() {
  useEffect(() => {
    const root = document.documentElement;
    if (!root.dataset.opening) return;
    const waiting = [...document.querySelectorAll<HTMLElement>("main > :is(section, .showcase, footer)")];
    const idle = window.requestIdleCallback ?? ((task: () => void) => window.setTimeout(task, 30));
    let done = false;

    const finish = () => {
      if (done) return;
      done = true;
      delete root.dataset.opening;
      waiting.forEach((section) => section.style.removeProperty("content-visibility"));
      document.removeEventListener("click", finish, true);
      window.removeEventListener("load", next);
    };
    const next = () => {
      if (done) return;
      const section = waiting.find((item) => !item.style.contentVisibility);
      if (!section) return finish();
      section.style.contentVisibility = "visible";
      idle(next);
    };

    // Un toque puede llevar a otra sección: todo debe tener ya su tamaño real.
    document.addEventListener("click", finish, true);
    if (document.readyState === "complete") idle(next);
    else window.addEventListener("load", next);
    return finish;
  }, []);

  return null;
}
