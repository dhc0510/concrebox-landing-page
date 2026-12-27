/** Dirección pública del servicio del chatbot. La escribe `npm run publicar`, en `asistente/`. Vacía: el chat no aparece. */
const publicada = "https://asistente-concrebox.novasoftware.workers.dev";
export const assistantUrl = process.env.NEXT_PUBLIC_ASISTENTE_URL || publicada;
/** Abre la galería de un modelo desde el chat. */
export const openModelEvent = "concrebox-open-model";
