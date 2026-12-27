"use client";

import Image from "next/image";
import { ArrowDown, Check, MessageCircle, Ruler } from "lucide-react";
import { useEffect, useRef } from "react";
import { ModelShowcase } from "./ModelShowcase";

/** Foto de la casa: tamaño real, encuadre y vidrio por el que se entra, en píxeles de la imagen. */
const photo = { width: 1672, height: 941 };
const glass = [
  [970, 452],
  [1097, 441],
  [1097, 590],
  [970, 587],
] as const;

const facts = ["Transportables o en sitio", "Diseño personalizable", "Construcción eficiente", "Adaptadas a tu terreno"];

const between = (value: number, from: number, to: number) => Math.min(Math.max((value - from) / (to - from), 0), 1);
const soft = (t: number) => t * t * (3 - 2 * t);

/**
 * Inicio. Al deslizar se encienden las luces, la cámara entra por el ventanal y adentro espera la vitrina.
 * Sin JavaScript o con movimiento reducido queda la foto con su texto y la vitrina debajo.
 */
export function HeroScene({ whatsapp }: { whatsapp: string }) {
  const sceneRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const houseRef = useRef<HTMLDivElement>(null);
  const nightRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const roomPhotoRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    const track = trackRef.current;
    const house = houseRef.current;
    const night = nightRef.current;
    const room = roomRef.current;
    const roomPhoto = roomPhotoRef.current;
    const shade = shadeRef.current;
    const copy = copyRef.current;
    const more = moreRef.current;
    if (!scene || !track || !house || !night || !room || !roomPhoto || !shade || !copy || !more) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    scene.classList.add("is-live");
    let frame = 0;
    let shown = -1;
    let size = { w: 0, h: 0, length: 1, quad: [] as number[][], cx: 0, cy: 0, zoom: 1 };

    const measure = () => {
      const w = room.clientWidth;
      const h = room.clientHeight;
      const boxH = house.clientHeight;
      const scale = Math.max(w / photo.width, boxH / photo.height);
      // Mismo encuadre que object-position en el CSS.
      const left = (w - photo.width * scale) * (Number.parseFloat(getComputedStyle(house).getPropertyValue("--frame-x")) / 100);
      const top = (boxH - photo.height * scale) / 2;
      const quad = glass.map(([x, y]) => [left + x * scale, top + y * scale]);
      const cx = (quad[0][0] + quad[1][0]) / 2;
      const cy = (quad[0][1] + quad[3][1]) / 2;
      const zoom = Math.max(w / (quad[1][0] - quad[0][0]), h / (quad[3][1] - quad[0][1])) * 1.16;
      size = { w, h, length: track.offsetHeight, quad, cx, cy, zoom };
      house.style.transformOrigin = `${cx}px ${cy}px`;
      shown = -1;
    };

    const draw = (p: number) => {
      const lights = soft(between(p, 0.04, 0.3));
      const enter = between(p, 0.3, 0.92);
      const z = Math.exp(Math.log(size.zoom) * soft(enter));
      const center = soft(between(p, 0.3, 0.72));
      // El ventanal va al centro sin que asome el borde de la foto.
      const dx = Math.min(Math.max((size.w / 2 - size.cx) * center, (size.w - size.cx) * (1 - z)), size.cx * (z - 1));
      const dy = Math.min((size.h / 2 - size.cy) * center, size.cy * (z - 1));
      const inside = enter >= 1;

      // Nunca llega a cero: así la foto ya está lista y el primer deslizamiento no se traba.
      night.style.opacity = String(Math.max(lights, 0.001));
      house.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(${z})`;
      house.style.visibility = inside ? "hidden" : "visible";

      const out = between(p, 0.03, 0.17);
      copy.style.opacity = String(1 - out);
      copy.style.transform = `translate3d(0, ${-out * 46}px, 0)`;
      copy.style.visibility = out >= 1 ? "hidden" : "visible";
      const moreIn = soft(between(p, 0.17, 0.29));
      const moreOut = between(p, 0.42, 0.54);
      more.style.opacity = String(moreIn * (1 - moreOut));
      more.style.transform = `translate3d(0, ${(1 - moreIn) * 30 - moreOut * 30}px, 0)`;
      more.style.visibility = moreIn > 0 && moreOut < 1 ? "visible" : "hidden";
      shade.style.opacity = String(1 - between(p, 0.4, 0.6));

      const visible = soft(between(p, 0.36, 0.58));
      room.style.opacity = String(Math.max(visible, 0.001));
      if (visible > 0) {
        const px = size.cx + dx;
        const py = size.cy + dy;
        const points = size.quad.map(([x, y]) => [px + (x - size.cx) * z, py + (y - size.cy) * z]);
        room.style.clipPath = inside ? "none" : `polygon(${points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;
        const paneW = (points[1][0] - points[0][0]) / size.w;
        const paneH = (points[3][1] - points[0][1]) / size.h;
        const fill = Math.min(1.04, Math.max(paneW, paneH) * 1.08);
        roomPhoto.style.transform = `translate3d(${px - size.w / 2}px, ${py - size.h / 2}px, 0) scale(${fill})`;
      }
    };

    const tick = () => {
      const target = between(-scene.getBoundingClientRect().top / size.length, 0, 1);
      // Suaviza la rueda del ratón; con el dedo casi no se nota.
      shown = shown < 0 || Math.abs(target - shown) < 0.0006 ? target : shown + (target - shown) * 0.24;
      draw(shown);
      frame = shown === target ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    measure();
    tick();
    const observer = new ResizeObserver(() => {
      measure();
      wake();
    });
    observer.observe(room);
    window.addEventListener("scroll", wake, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", wake);
      scene.classList.remove("is-live");
    };
  }, []);

  return (
    <section id="inicio" className="scene" ref={sceneRef}>
      <div className="scene__stage">
        <div className="scene__house" ref={houseRef}>
          <Image
            src="/images/inicio/casa-tarde.webp"
            alt="Casa modular de lujo CONCREBOX rodeada de naturaleza tropical"
            fill
            priority
            sizes="100vw"
          />
          <div className="scene__night" ref={nightRef}>
            <Image src="/images/inicio/casa-noche.webp" alt="" fill loading="eager" sizes="100vw" />
          </div>
        </div>
        <div className="scene__shade" ref={shadeRef} />
        <div className="scene__room" ref={roomRef}>
          <div ref={roomPhotoRef}>
            <Image src="/images/inicio/interior-noche.webp" alt="" fill loading="eager" fetchPriority="low" sizes="100vw" />
          </div>
        </div>
        <div className="scene__copy" ref={copyRef}>
          <p className="scene__kicker">Arquitectura modular · Panamá</p>
          <h1>Casas modulares construidas para tu terreno y estilo de vida</h1>
          <div className="scene__actions">
            <a className="hero-action hero-action--main" href="#ver-modelos">
              Ver modelos <ArrowDown size={20} aria-hidden="true" />
            </a>
            <a className="hero-action" href="#terreno">
              <Ruler size={20} aria-hidden="true" /> <span>Probar en mi terreno</span>
            </a>
            <a className="hero-action" href={whatsapp} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={20} aria-hidden="true" /> <span>Cotizar mi proyecto</span>
            </a>
          </div>
          <span className="scene__hint" aria-hidden="true">
            Desliza y entra
            <i />
          </span>
        </div>
        <div className="scene__more" ref={moreRef}>
          <p>
            En CONCREBOX diseñamos y desarrollamos viviendas modulares que pueden ser transportadas o construidas
            directamente en sitio, combinando diseño moderno, eficiencia constructiva y personalización.
          </p>
          <ul>
            {facts.map((fact) => (
              <li key={fact}>
                <Check size={17} aria-hidden="true" /> {fact}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="scene__track" ref={trackRef} aria-hidden="true" />
      <ModelShowcase />
    </section>
  );
}
