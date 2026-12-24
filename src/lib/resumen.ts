import { palabras } from "@/data/guion";

/** Las primeras frases de un texto, sin pasar de unas 20 palabras */
export function resumen(texto: string, max = 26) {
  const t = texto.replace(/\s+/g, " ").trim();
  const frases = t.match(/.+?[.!?](?=\s|$)/g) ?? [t];
  let primera = frases[0];
  for (const f of frases.slice(1)) {
    if (palabras(primera + f) > 20) break;
    primera += f;
  }
  const p = primera.split(" ");
  return p.length <= max ? primera : `${p.slice(0, max).join(" ")}...`;
}
