// Revisa que la versión de la IA no cambie los hechos que escribió la persona.

const MESES = "enero febrero marzo abril mayo junio julio agosto septiembre setiembre octubre noviembre diciembre";
const DIAS = "lunes martes miércoles jueves viernes sábado domingo";
const FECHAS = new Set(`${MESES} ${DIAS}`.split(" "));

const numeros = (t: string) => (t.match(/\d+(?:[.,:]\d+)*/g) ?? []).map((x) => x.replace(/[.,:]/g, ""));
const terminos = (t: string) => t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
/** Palabras con mayúscula en mitad de frase: nombres de personas, lugares y marcas */
const propios = (t: string) => t.match(/(?<=[\p{L}\p{N},;:] )\p{Lu}[\p{L}\p{N}]*/gu) ?? [];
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
  const enVersion = new Set(terminos(version));
  const nuevos = propios(version).filter((x) => !palabras.has(x.toLowerCase()));
  if (nuevos.length) dudas.push(`No está en tus respuestas: ${[...new Set(nuevos)].join(", ")}.`);
  const enStartup = new Set(terminos(startup));
  const perdidos = propios(guion).filter((x) => !enVersion.has(x.toLowerCase()) && !enStartup.has(x.toLowerCase()));
  if (perdidos.length) dudas.push(`Sacó de tu texto: ${[...new Set(perdidos)].join(", ")}.`);
  if (startup && guion.includes(startup) && !version.includes(startup)) dudas.push(`Sacó el nombre ${startup}.`);
  if (futuros(version) < futuros(guion)) dudas.push("Puede dar por hecho algo que tú escribiste en futuro.");
  return { inventados: [...new Set(inventados)], dudas };
}
