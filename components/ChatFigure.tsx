import Image from "next/image";

/** Personaje del asistente: una casa modular con los colores de la marca. */
export function ChatFigure({ thinking = false }: { thinking?: boolean }) {
  return (
    <Image
      className={`chat-figure ${thinking ? "is-thinking" : ""}`}
      src="/images/asistente/cara.webp"
      alt=""
      width={96}
      height={96}
    />
  );
}
