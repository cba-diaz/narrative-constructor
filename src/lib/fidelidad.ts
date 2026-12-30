// Revisa que la versión de la IA no cambie los hechos que escribió la persona.

const MESES = "enero febrero marzo abril mayo junio julio agosto septiembre setiembre octubre noviembre diciembre";
const DIAS = "lunes martes miércoles jueves viernes sábado domingo";
const FECHAS = new Set(`${MESES} ${DIAS}`.split(" "));

const numeros = (t: string) => (t.match(/\d+(?:[.,:]\d+)*/g) ?? []).map((x) => x.replace(/[.,:]/g, ""));
const terminos = (t: string) => t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const futuros = (t: string) =>
  (t.toLowerCase().match(/(?<!\p{L})(?:(?:voy|va|van|vamos) a \p{L}+r(?:se|lo|la|los|las|le|les)?|\p{L}*[aeid]r(?:á|án|é|emos))(?!\p{L})/gu) ?? []).filter(
    (x) => !/^(queremos|corremos)$/.test(x),
  ).length;

export interface Revision {
  /** Cifras y fechas que la persona no escribió: esa versión no se ofrece */
  inventados: string[];
  /** Cosas que conviene mirar antes de usarla */
  dudas: string[];
}

/**
 * @param version texto de la IA
 * @param guion texto armado con las respuestas
 * @param datos todo lo que la persona escribió en el bloque
 */
export function revisar(version: string, guion: string, datos: string, startup: string): Revision {
  const fuente = `${guion}\n${datos}\n${startup}`;
  const conocidos = new Set(numeros(fuente));
  const palabras = new Set(terminos(fuente));

  const inventados = (version.match(/\d+(?:[.,:]\d+)*/g) ?? []).filter((x) => !conocidos.has(x.replace(/[.,:]/g, "")));
  inventados.push(...terminos(version).filter((x) => FECHAS.has(x) && !palabras.has(x)));

  const dudas: string[] = [];
  const nombres = [...version.matchAll(/(?<=[\p{L}\p{N},;:] )\p{Lu}[\p{L}\p{N}]*/gu)].map((m) => m[0]).filter((x) => !palabras.has(x.toLowerCase()));
  if (nombres.length) dudas.push(`No está en tus respuestas: ${[...new Set(nombres)].join(", ")}.`);
  if (startup && guion.includes(startup) && !version.includes(startup)) dudas.push(`Sacó el nombre ${startup}.`);
  if (futuros(version) < futuros(guion)) dudas.push("Puede dar por hecho algo que tú escribiste en futuro.");
  return { inventados: [...new Set(inventados)], dudas };
}
