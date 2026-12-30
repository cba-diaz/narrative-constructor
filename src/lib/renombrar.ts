import type { PitchData } from "@/hooks/usePitchStore";

/** Cambia el nombre de la startup, también dentro de las respuestas y los textos ya escritos */
export function renombrar(data: PitchData, nuevo: string): PitchData {
  const antes = data.startupName.trim();
  const nombre = nuevo.trim();
  if (!nombre || nombre === antes) return data;
  // Un nombre todo en minúsculas puede ser una palabra corriente: en ese caso no se tocan los textos
  if (!/[\p{Lu}\p{N}]/u.test(antes)) return { ...data, startupName: nombre };
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${antes.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "gu");
  const cambiar = <T,>(x: T): T => {
    if (typeof x === "string") return x.replace(re, () => nombre) as T;
    if (Array.isArray(x)) return x.map(cambiar) as T;
    if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, cambiar(v)])) as T;
    return x;
  };
  return { ...data, startupName: nombre, blocks: cambiar(data.blocks), sections: cambiar(data.sections), pitchKit: cambiar(data.pitchKit) };
}
