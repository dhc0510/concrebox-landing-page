import { ArrowDown, Check, MessageCircle, Ruler } from "lucide-react";
import { whatsapp } from "@/data/contacto";

const facts = ["Transportables o en sitio", "Diseño personalizable", "Construcción eficiente", "Adaptadas a tu terreno"];

/** Título y accesos del inicio, iguales en todas las versiones. En celular se muestra la forma corta. */
export function HeroCopy() {
  return (
    <div className="hero-copy">
      <p className="hero-copy__kicker">Arquitectura modular · Panamá</p>
      <h1>
        Casas modulares <span className="hero-copy__more">construidas </span>para tu terreno
        <span className="hero-copy__more"> y estilo de vida</span>
      </h1>
      <div className="hero-copy__actions">
        <a className="hero-action hero-action--main" href="#ver-modelos">
          Ver modelos <ArrowDown size={20} aria-hidden="true" />
        </a>
        <a className="hero-action" href="#terreno">
          <Ruler size={20} aria-hidden="true" /> <span>Probar en mi terreno</span>
        </a>
        <a className="hero-action" href={whatsapp} target="_blank" rel="noopener noreferrer">
          <MessageCircle size={20} aria-hidden="true" /> <span>
            Cotizar<span className="hero-copy__more"> mi proyecto</span>
          </span>
        </a>
      </div>
    </div>
  );
}

export function HeroFacts() {
  return (
    <div className="hero-facts">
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
  );
}
