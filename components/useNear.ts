import { useEffect, useState, type RefObject } from "react";

/** Avisa una sola vez que el elemento está por entrar en pantalla, para descargar sus fotos hasta entonces. */
export function useNear(ref: RefObject<Element | null>) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    if (near || !ref.current) return;
    const watcher = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setNear(true), {
      rootMargin: "900px 0px",
    });
    watcher.observe(ref.current);
    return () => watcher.disconnect();
  }, [near, ref]);
  return near;
}
