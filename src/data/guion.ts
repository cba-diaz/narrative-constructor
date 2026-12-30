// Preguntas del constructor: una por pantalla. Las respuestas se guardan con los mismos
// ids de ejercicio y campo que usaba el sitio, así los pitches ya empezados siguen valiendo.
// Los ejemplos son de TécnicoYa, la startup de ejemplo de data/blocks.ts.
import type { ExerciseData } from "@/hooks/usePitchStore";

type Secciones = Record<number, { exercises?: Record<string, ExerciseData> } | undefined>;

export interface Contexto {
  startup: string;
  /** Respuesta guardada, o "" si no hay */
  v: (ejercicio: string, campo: string) => string;
  /** Nombre del protagonista del bloque 1 */
  prota: string;
  /** Nombre de quien tiene la cuenta, para escribir su parte en primera persona */
  persona: string;
}

export interface Campo {
  ej: string;
  id: string;
  etiqueta?: string;
  ejemplo: string;
  linea?: boolean;
  numero?: boolean;
  opciones?: { valor: string; texto: string }[];
  defecto?: (c: Contexto) => string;
}

export interface Pregunta {
  clave: string;
  titulo: (c: Contexto) => string;
  ayuda?: (c: Contexto) => string;
  /** Frase ya empezada: la persona solo la termina */
  inicio?: (c: Contexto) => string;
  campos: Campo[];
  /** Convierte la respuesta en una línea del guión. Sin esto, la respuesta solo le sirve a la IA */
  armar?: (c: Contexto) => string;
  si?: (c: Contexto) => boolean;
  aviso?: (c: Contexto) => string | null;
  parrafo?: boolean;
  maxPalabras?: number;
  filas?: boolean;
}

export interface GrupoExtra {
  nombre: string;
  para: string;
  preguntas: Pregunta[];
}

export interface GuionBloque {
  numero: number;
  preguntas: Pregunta[];
  extras: GrupoExtra[];
}

// Palabras que en mitad de frase van con minúscula aunque el teléfono las ponga con mayúscula
const COMUNES = new Set(
  ("el la los las un una unos unas no que es son se su sus de del en con por para y a al hay como cuando nos somos tenemos " +
    "hacemos ser tener poder gana ganan pasó puede pueden usa usan entra elige abre lunes martes miércoles jueves viernes sábado domingo " +
    "cada más estudiantes empresas personas clientes usuarios ambos termina recibe ahorra construimos conectamos ayudamos ayuda capacita vende conecta mensual " +
    "este esta estos estas ya hoy nuestro nuestra nuestros nuestras muchos muchas todos todas tengo").split(" "),
);

const limpia = (t: string) => t.trim().replace(/\s+/g, " ");
const punto = (t: string) => (t && !/[.!?…]["»”]?$/.test(t) ? t.replace(/[,;:]$/, "") + "." : t);
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const minuscula = (t: string) => {
  const primera = t.split(/[\s,.;:]/)[0];
  return COMUNES.has(primera.toLowerCase()) || /^[A-Z][a-záéíóú]+mos$/.test(primera) ? t.charAt(0).toLowerCase() + t.slice(1) : t;
};
const sinPunto = (t: string) => limpia(t).replace(/\.+$/, "");
/** "jaime soto" pasa a "Jaime Soto". Si ya hay una mayúscula, o es una descripción ("un panadero"), queda como está */
export const nombrePropio = (t: string) => {
  const r = sinPunto(t);
  if (/\p{Lu}/u.test(r) || /^(un|una|unos|unas|el|la|los|las|mi|mis|tu)\s/i.test(r)) return r;
  return r.replace(/(?<![\p{L}\p{N}])\p{L}+/gu, (p, i) => (i && /^(de|del|la|las|los|y|e)$/.test(p) ? p : mayuscula(p)));
};
const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
/** ¿Ese nombre es el de quien está escribiendo el pitch? */
const esYo = (c: Contexto, campo: string) => {
  const a = sinTildes(sinPunto(c.v("8_1", campo))).split(" ");
  const b = sinTildes(limpia(c.persona)).split(" ");
  if (!a[0] || a[0] !== b[0]) return false;
  return a.length < 2 || b.length < 2 || b.includes(a[1]) || a.includes(b[1]);
};
const presentar = (c: Contexto, n: string, r: string, yo: boolean) => {
  if (!yo) return `${n} es ${r}.`;
  return r ? `Yo soy ${n}, ${/ de /i.test(r) ? r : `${r} de ${c.startup}`}.` : `Yo soy ${n}.`;
};
const edadPosible = (t: string) => {
  const e = Number(t.match(/\d+/)?.[0]);
  return e >= 1 && e <= 110 ? e : null;
};
const MONEDA = /[$€£]|(?<!\p{L})(usd|clp|cop|mxn|pen|ars|eur|uf|d[oó]lar(es)?|pesos?|euros?|soles|reales|lucas|plata|dinero|capital|inversi[oó]n)(?!\p{L})/iu;
/** Solo es falso si se nota que pide otra cosa: "10 aceleradoras", "una alianza" */
export const pideDinero = (c: Contexto) => {
  const t = c.v("7_1", "monto").trim();
  if (!t || MONEDA.test(t)) return true;
  const m = t.match(/\d[\d.,]*\s*(?:(?:mil|mill[oó]n|millones|mm|m|k)(?!\p{L})\s*)?(?:de\s+)?(\p{L}+)?/iu);
  if (!m) return /mill[oó]n|(?<!\p{L})mil(?!\p{L})/iu.test(t);
  return !m[1] || /^(para|en|por|a|al|y|o|como|con|que|m[aá]s|entre|hasta|este|durante|mensuales|anuales)$/i.test(m[1]);
};

/** Une el inicio de la frase con la respuesta, sin repetir palabras si la persona las volvió a escribir */
export function frase(inicio: string, respuesta: string): string {
  // A una pregunta "¿Por qué...?" se responde "Porque...", y esa palabra sobra en el guión
  const r = limpia(respuesta).replace(/^porque\s+/i, "");
  if (!r) return "";
  if (!inicio) return punto(mayuscula(r));
  const a = inicio.split(" ");
  const b = r.split(" ");
  const norm = (x: string) => x.toLowerCase().replace(/[,.;:]/g, "");
  let n = Math.min(a.length, b.length - 1);
  while (n > 0 && a.slice(-n).map(norm).join(" ") !== b.slice(0, n).map(norm).join(" ")) n--;
  return punto(mayuscula(`${inicio} ${minuscula(b.slice(n).join(" "))}`));
}

/** Lee "2,340", "1,6 millones" o "42 mil" como número. Devuelve null si no está claro */
export function aNumero(texto: string): number | null {
  const m = texto.match(/\d[\d.,]*/);
  if (!m) return null;
  let s = m[0].replace(/[.,]$/, "");
  s = /^\d{1,3}([.,]\d{3})+$/.test(s) ? s.replace(/[.,]/g, "") : s.replace(/[.,](?=\d{3}\D)/g, "").replace(",", ".");
  const n = Number(s);
  if (!Number.isFinite(n)) return null;
  const resto = texto.slice(m.index! + m[0].length).toLowerCase();
  if (/^\s*(millones|millón|mm\b|m\b)/.test(resto)) return n * 1e6;
  if (/^\s*(mil\b|k\b)/.test(resto)) return n * 1e3;
  return n;
}

const simple = (ej: string, id: string) => (c: Contexto) => frase("", c.v(ej, id));
const con = (inicio: (c: Contexto) => string, ej: string, id: string) => (c: Contexto) => frase(inicio(c), c.v(ej, id));

/** Pregunta de una sola respuesta */
function una(
  ej: string,
  id: string,
  titulo: string | ((c: Contexto) => string),
  ejemplo: string,
  resto: Partial<Pregunta> & { linea?: boolean; guion?: boolean } = {},
): Pregunta {
  const { linea, guion = true, ...q } = resto;
  return {
    clave: id,
    titulo: typeof titulo === "string" ? () => titulo : titulo,
    campos: [{ ej, id, ejemplo, linea }],
    armar: guion ? (q.inicio ? con(q.inicio, ej, id) : simple(ej, id)) : undefined,
    ...q,
  };
}

const METRICAS: Record<string, string> = {
  usuarios: "usuarios activos",
  clientes: "clientes que pagan",
  revenue: "en ventas al mes",
  transacciones: "transacciones",
};
const sinClientes = (c: Contexto) => c.v("4_1", "tipo_metrica") === "sin_traccion";
const nombreMetrica = (c: Contexto) => {
  const t = c.v("4_1", "tipo_metrica");
  return METRICAS[t] ?? (sinPunto(c.v("4_1", "otra_metrica")).toLowerCase() || "clientes");
};
export function crecimiento(c: Contexto): string {
  const a = aNumero(c.v("4_1", "numero_inicio"));
  const b = aNumero(c.v("4_1", "numero_hoy"));
  if (!a || !b || b <= a) return "";
  return `${Math.round(((b - a) / a) * 100)}%`;
}
export function relacion(c: Contexto): string {
  const cac = aNumero(c.v("6_2", "cac"));
  const ltv = aNumero(c.v("6_2", "ltv"));
  if (!cac || !ltv || ltv <= cac) return "";
  return `${Math.round(ltv / cac)} a 1`;
}
export function sumaUsos(c: Contexto): number {
  return [1, 2, 3].reduce((t, i) => t + (aNumero(c.v("7_1", `cat_${i}_porcentaje`)) ?? 0), 0);
}
const lista = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`);

export const guion: GuionBloque[] = [
  {
    numero: 1,
    preguntas: [
      {
        clave: "nombre",
        titulo: () => "¿A quién le pasa el problema?",
        ayuda: () => "Piensa en una persona de verdad, no en un segmento de mercado. Puedes cambiarle el nombre.",
        campos: [
          { ej: "1_3", id: "nombre", etiqueta: "Nombre", ejemplo: "Carlos", linea: true },
          { ej: "1_3", id: "edad", etiqueta: "Edad", ejemplo: "24", linea: true, numero: true },
        ],
        armar: (c) => {
          const n = nombrePropio(c.v("1_3", "nombre"));
          const e = edadPosible(c.v("1_3", "edad"));
          return n && e ? `${n} tiene ${e} años.` : n ? `Esta es la historia de ${n}.` : "";
        },
        aviso: (c) => (c.v("1_3", "edad").trim() && !edadPosible(c.v("1_3", "edad")) ? "Revisa la edad. Mientras tanto no la ponemos en tu guión." : null),
      },
      {
        clave: "profesion",
        titulo: (c) => `¿Qué hace ${c.prota} y dónde vive?`,
        campos: [
          { ej: "1_3", id: "profesion", etiqueta: "Trabajo o rol", ejemplo: "mesero", linea: true },
          { ej: "1_3", id: "ciudad", etiqueta: "Ciudad y país", ejemplo: "Medellín, Colombia", linea: true },
        ],
        armar: (c) => {
          const p = sinPunto(c.v("1_3", "profesion"));
          const l = nombrePropio(c.v("1_3", "ciudad"));
          const pp = p && p.charAt(0).toLowerCase() + p.slice(1);
          return p && l ? `Es ${pp} y vive en ${l}.` : p ? `Es ${pp}.` : l ? `Vive en ${l}.` : "";
        },
      },
      una("1_3", "aspiracion", (c) => `¿Qué quiere lograr ${c.prota}?`, "ser técnico en refrigeración, porque vio que pagan tres veces más", {
        inicio: (c) => `${c.prota} quiere`,
      }),
      una("1_3", "frustracion", "¿Qué se lo impide?", "el curso cuesta 8 millones, dura 18 meses y no puede dejar de trabajar", {
        inicio: () => "El problema es que",
        ayuda: () => "Lo que pierde: tiempo, dinero, una oportunidad.",
        parrafo: true,
      }),
      una("1_3", "momento", "¿En qué momento se nota más?", "el miércoles a las 6 de la tarde, cuando revisa el saldo y no le alcanza para el arriendo", {
        inicio: () => "El peor momento es",
        ayuda: () => "Un día y una hora convierten el problema en una escena.",
      }),
      una("1_4", "cantidad", "¿Cuántos casos como este hay?", "340.000 vacantes técnicas sin llenar en Colombia", {
        inicio: () => "Hoy hay",
        ayuda: () => "Un número que puedas defender si te preguntan de dónde salió.",
        parrafo: true,
        aviso: (c) => (c.v("1_4", "cantidad") && !/\d|mil|cien/i.test(c.v("1_4", "cantidad")) ? "Prueba con un número. 'Muchos' no se recuerda." : null),
      }),
    ],
    extras: [
      {
        nombre: "Conoce mejor a tu protagonista",
        para: "Más detalle humano para la escena",
        preguntas: [
          una("1_3", "contexto", (c) => `¿Con quién vive o quién depende de ${c.prota}?`, "Vive con su mamá y su hermana menor. Es el principal ingreso del hogar.", { guion: false }),
          una("1_4", "frecuencia", "¿Cada cuánto pasa?", "cada mes", { linea: true, guion: false }),
          una("1_4", "tangible", "¿Cómo harías que ese número se pueda imaginar?", "Es como llenar siete estadios con puestos de trabajo que nadie toma", { guion: false }),
        ],
      },
      {
        nombre: "Los cinco por qué",
        para: "Para llegar a la causa de fondo",
        preguntas: [
          una("1_2", "nivel_0", "¿Qué problema resuelve tu startup?", "Los jóvenes no pueden estudiar una carrera técnica", { guion: false }),
          ...[1, 2, 3, 4, 5].map((n) =>
            una("1_2", `nivel_${n}`, n === 5 ? "Una última vez: ¿por qué?" : "¿Por qué pasa eso?", "Porque los cursos son en horario de trabajo", {
              guion: false,
              ayuda: (c) => {
                const previa = c.v("1_2", `nivel_${n - 1}`);
                return previa ? `Escribiste: "${sinPunto(previa)}".` : "Responde sobre lo que escribiste en la pregunta anterior.";
              },
            }),
          ),
          {
            clave: "nivel_ataque",
            titulo: () => "¿Tu solución ataca la causa de fondo?",
            ayuda: (c) => (c.v("1_2", "nivel_5") ? `Llegaste hasta aquí: "${sinPunto(c.v("1_2", "nivel_5"))}".` : ""),
            campos: [
              {
                ej: "1_2",
                id: "nivel_ataque",
                ejemplo: "",
                opciones: [
                  { valor: "nivel_5", texto: "Sí, ataca la causa" },
                  { valor: "nivel_1", texto: "No, solo alivia el síntoma" },
                ],
              },
            ],
            aviso: (c) =>
              c.v("1_2", "nivel_ataque") === "nivel_1"
                ? "Una solución que solo alivia el síntoma es fácil de copiar. Piensa cómo acercarla a la causa."
                : null,
          },
        ],
      },
      {
        nombre: "Tu startup en 8 palabras",
        para: "Una frase para abrir el pitch",
        preguntas: [
          una("1_1", "sin_limite", (c) => `¿Qué hace ${c.startup}? Escribe todo lo que quieras`, "Capacitamos técnicos industriales con clases nocturnas...", { guion: false }),
          una("1_1", "max_20", "Ahora en 20 palabras", "Formamos técnicos en 12 semanas, de noche, con prácticas en empresas que después los contratan", { guion: false, maxPalabras: 20, ayuda: (c) => c.v("1_1", "sin_limite") }),
          una("1_1", "max_12", "Ahora en 12", "Formamos técnicos en 12 semanas para empresas que los contratan", { guion: false, maxPalabras: 12, ayuda: (c) => c.v("1_1", "max_20") }),
          una("1_1", "max_8", "Y ahora en 8", "Técnicos listos para trabajar en 12 semanas", { guion: false, maxPalabras: 8, ayuda: (c) => c.v("1_1", "max_12") }),
        ],
      },
    ],
  },
  {
    numero: 2,
    preguntas: [
      una("2_1", "que_hace", (c) => `¿Qué hace ${c.startup}, en una frase?`, "capacita técnicos en 12 semanas con clases nocturnas", {
        inicio: (c) => c.startup,
        ayuda: () => "Como se lo dirías a tu mamá. Sin siglas ni tecnología.",
        aviso: (c) =>
          /\b(ia|inteligencia artificial|machine learning|blockchain|dashboard|plataforma saas)\b/i.test(c.v("2_1", "que_hace"))
            ? "Cuenta el resultado, no la tecnología. ¿Qué logra la persona?"
            : null,
      }),
      una("2_1", "primer_momento", (c) => `¿Cómo la usa ${c.prota} la primera vez?`, "elige refrigeración industrial y empieza a estudiar después del trabajo", {
        inicio: (c) => c.prota,
        parrafo: true,
      }),
      una("2_1", "que_cambio", (c) => `¿Qué cambia en la vida de ${c.prota}?`, "pasó de ganar el mínimo a ganar 3,2 millones mensuales", {
        inicio: (c) => `Con eso, ${c.prota}`,
        ayuda: () => "Algo que se pueda ver o medir. Si todavía no tienes clientes, escríbelo en futuro: 'va a ganar...'.",
      }),
      una("2_1", "promesa", "¿Qué puede esperar cualquier cliente?", "termina con un certificado y tres ofertas de empleo", {
        inicio: (c) => `Quien usa ${c.startup}`,
        parrafo: true,
      }),
    ],
    extras: [
      {
        nombre: "El peor día de tu cliente",
        para: "Una historia real, con día, hora y costo",
        preguntas: [
          una("2_1", "cliente_problema", "¿Cuál era su mayor problema antes de conocerte?", "No encontraba un curso que calzara con su horario", { guion: false }),
          {
            clave: "dia_desastre",
            titulo: () => "¿Cuándo fue ese día?",
            campos: [
              { ej: "2_1", id: "dia_desastre", etiqueta: "Día", ejemplo: "lunes", linea: true },
              { ej: "2_1", id: "hora_desastre", etiqueta: "Hora", ejemplo: "07:30", linea: true },
            ],
          },
          una("2_1", "que_paso", "¿Qué pasó exactamente?", "Perdió el cupo porque salió tarde del turno", { guion: false }),
          una("2_1", "costo_incidente", "¿Cuánto le costó?", "200.000 pesos de matrícula", { guion: false, linea: true }),
          {
            clave: "tiempo_ahorrado",
            titulo: () => "¿Cuánto ahorra ahora?",
            campos: [
              { ej: "2_1", id: "tiempo_ahorrado", etiqueta: "Tiempo", ejemplo: "3 horas al día", linea: true },
              { ej: "2_1", id: "dinero_ahorrado", etiqueta: "Dinero", ejemplo: "15.000 al mes", linea: true },
            ],
          },
        ],
      },
    ],
  },
  {
    numero: 3,
    preguntas: [
      {
        clave: "competidor_nombre",
        titulo: () => "¿Qué usa la gente hoy, en vez de tu startup?",
        ayuda: () => "Un competidor o la alternativa de siempre: una planilla, un consultor, no hacer nada.",
        campos: [
          { ej: "3_1", id: "competidor_nombre", etiqueta: "Nombre", ejemplo: "Coursera y Platzi", linea: true },
          { ej: "3_1", id: "competidor_bien", etiqueta: "¿Qué hace bien?", ejemplo: "enseñan habilidades digitales", linea: true },
        ],
        armar: (c) => {
          const n = sinPunto(c.v("3_1", "competidor_nombre"));
          const b = c.v("3_1", "competidor_bien");
          return n && b ? frase(n, b) : n ? `Hoy la alternativa es ${minuscula(n)}.` : "";
        },
      },
      una("3_1", "diferenciacion", "¿Qué haces tú que ellos no pueden decir?", "construimos la red de talleres de práctica más grande de Colombia", {
        inicio: () => "Nosotros",
        parrafo: true,
        aviso: (c) => {
          const t = c.v("3_1", "diferenciacion").toLowerCase();
          if (/barat|menor precio|más económic/.test(t)) return "Un precio más bajo se copia en una semana. ¿Qué te permite cobrar menos?";
          if (/\bia\b|inteligencia artificial/.test(t)) return "Usar IA ya no diferencia a nadie. ¿Qué logras con ella que otros no?";
          if (/servicio al cliente|mejor servicio|mejor atención/.test(t)) return "Todos dicen eso. Busca algo que se pueda comprobar.";
          if (/más rápid/.test(t)) return "¿Cuánto más rápido? Pon el número.";
          if (/tecnología (superior|de punta)/.test(t)) return "Muéstralo con un resultado, no con la tecnología.";
          const r = sinPunto(c.v("3_1", "competidor_nombre"));
          return t && r ? `Prueba rápida: léela empezando con "${r}". Si sigue siendo cierta, busca algo más tuyo.` : null;
        },
      }),
      una("3_1", "prueba", "¿Qué dato lo demuestra?", "340 empresas nos prestan sus talleres para las prácticas", {
        ayuda: () => "Una cifra, un contrato o un resultado que alguien pueda verificar.",
        parrafo: true,
      }),
    ],
    extras: [
      {
        nombre: "Los tres por qué de tu cliente",
        para: "Lo que de verdad valora de ti",
        preguntas: [
          una("3_1", "cliente_dice_1", "¿Qué te dice un cliente cuando está contento?", "Me ahorra mucho tiempo", { guion: false }),
          ...[1, 2, 3].map((n) =>
            una("3_1", `pq_1_${n}`, n === 1 ? "¿Por qué le importa eso?" : "¿Y por qué le importa eso otro?", ["Porque puedo estudiar sin dejar el trabajo", "Porque así no pierdo el sueldo", "Porque puedo mantener a mi familia"][n - 1], {
              guion: false,
              ayuda: (c) => {
                const p = c.v("3_1", n === 1 ? "cliente_dice_1" : `pq_1_${n - 1}`);
                return p ? `Escribiste: "${sinPunto(p)}".` : "";
              },
            }),
          ),
        ],
      },
    ],
  },
  {
    numero: 4,
    preguntas: [
      {
        clave: "tipo_metrica",
        titulo: () => "¿Con qué número muestras que funciona?",
        ayuda: () => "Elige uno solo, el que mejor te represente.",
        campos: [
          {
            ej: "4_1",
            id: "tipo_metrica",
            ejemplo: "",
            opciones: [
              { valor: "usuarios", texto: "Usuarios activos" },
              { valor: "clientes", texto: "Clientes que pagan" },
              { valor: "revenue", texto: "Ventas al mes" },
              { valor: "transacciones", texto: "Transacciones" },
              { valor: "otra", texto: "Otro número" },
              { valor: "sin_traccion", texto: "Todavía no tengo clientes" },
            ],
          },
        ],
      },
      una("4_1", "otra_metrica", "¿Qué estás contando?", "técnicos graduados", { linea: true, guion: false, si: (c) => c.v("4_1", "tipo_metrica") === "otra" }),
      {
        clave: "numero_hoy",
        titulo: () => "¿Cuánto era al empezar y cuánto es hoy?",
        ayuda: () => "Solo lo que ya pasó. Las proyecciones van en otro bloque.",
        si: (c) => !sinClientes(c),
        campos: [
          { ej: "4_1", id: "numero_inicio", etiqueta: "Al empezar", ejemplo: "50", linea: true },
          { ej: "4_1", id: "numero_hoy", etiqueta: "Hoy", ejemplo: "2.340", linea: true },
          { ej: "4_1", id: "periodo", etiqueta: "¿En cuánto tiempo?", ejemplo: "18 meses", linea: true },
        ],
        armar: (c) => {
          const a = sinPunto(c.v("4_1", "numero_inicio"));
          const b = sinPunto(c.v("4_1", "numero_hoy"));
          const p = sinPunto(c.v("4_1", "periodo")).replace(/^en /i, "");
          const m = nombreMetrica(c);
          if (!b) return "";
          if (!a) return `Hoy tenemos ${b} ${m}.`;
          const g = crecimiento(c);
          return `${p ? `En ${p} pasamos` : "Pasamos"} de ${a} a ${b} ${m}.${g ? ` Es un crecimiento de ${g}.` : ""}`;
        },
      },
      una("4_1", "validacion", "¿Qué has probado hasta ahora?", "entrevistamos a 40 personas y 12 dejaron sus datos para el primer curso", {
        inicio: () => "Hasta ahora",
        ayuda: () => "Entrevistas, una lista de espera, un piloto. Eso también es tracción.",
        si: sinClientes,
      }),
      una("4_1", "logro_reciente", "¿Qué buena noticia tuviste este mes?", "Este mes sumamos 92 empresas nuevas", {
        parrafo: true,
        aviso: (c) => (/esperamos|proyectamos|potencial/i.test(c.v("4_1", "logro_reciente")) ? "Cuenta algo que ya pasó, con fecha o cifra." : null),
      }),
      una("4_1", "senal_crecimiento", (c) => (sinClientes(c) ? "¿Por qué va a crecer?" : "¿Por qué va a seguir creciendo?"), "tenemos una lista de espera de 4.200 estudiantes", {
        inicio: (c) => (sinClientes(c) ? "Vamos a crecer porque" : "Vamos a seguir creciendo porque"),
      }),
    ],
    extras: [
      {
        nombre: "Tres hitos de tu historia",
        para: "Fechas que muestran el avance",
        preguntas: [1, 2, 3].map((n) => ({
          clave: `hito_${n}`,
          titulo: () => ["¿Cuál fue el primer hito?", "¿Y el segundo?", "¿Y el más reciente?"][n - 1],
          campos: [
            { ej: "4_1", id: `hito_${n}_fecha`, etiqueta: "Mes y año", ejemplo: ["Marzo 2024", "Agosto 2024", "Diciembre 2024"][n - 1], linea: true },
            { ej: "4_1", id: `hito_${n}_metrica`, etiqueta: "Número", ejemplo: ["120 estudiantes", "890 estudiantes", "2.340 graduados"][n - 1], linea: true },
            { ej: "4_1", id: `hito_${n}_contexto`, etiqueta: "¿Qué pasó?", ejemplo: ["Lanzamos en Medellín", "Abrimos en Bogotá", "Ya operamos en 4 ciudades"][n - 1], linea: true },
          ],
        })),
      },
    ],
  },
  {
    numero: 5,
    preguntas: [
      una("5_1", "circulo_1", "¿Cuántos clientes posibles hay donde trabajas hoy?", "En Colombia hay 340.000 vacantes técnicas sin llenar", {
        ayuda: () => "Cuenta personas o empresas. Se imaginan mejor que los millones de dólares.",
      }),
      una("5_1", "valor_promedio", "¿Cuánto vale para ti cada cliente?", "400 dólares por curso", { inicio: () => "Cada cliente vale", linea: true }),
      una("5_1", "circulo_2", "¿A dónde creces después?", "México y Perú, con 800.000 vacantes más", { inicio: () => "Después viene", parrafo: true }),
      {
        clave: "competidor_principal",
        titulo: () => "¿Contra quién compites ahí?",
        ayuda: () => "Nómbralo. Decir que no tienes competencia resta confianza.",
        parrafo: true,
        campos: [
          { ej: "5_2", id: "competidor_principal", etiqueta: "Nombre", ejemplo: "el SENA", linea: true, defecto: (c) => c.v("3_1", "competidor_nombre") },
          { ej: "5_2", id: "competidor_debilidad", etiqueta: "¿Qué no resuelve?", ejemplo: "tiene cupos limitados y tiempos largos", linea: true },
        ],
        armar: (c) => {
          const n = sinPunto(c.v("5_2", "competidor_principal"));
          const d = c.v("5_2", "competidor_debilidad");
          return n && d ? frase(`Competimos con ${minuscula(n)}, que`, d) : n && n !== sinPunto(c.v("3_1", "competidor_nombre")) ? `Competimos con ${minuscula(n)}.` : "";
        },
      },
      una("5_2", "tu_ventaja", "¿Por qué ganas tú?", "somos los únicos que combinan formación y empleo garantizado", { inicio: () => "Nosotros" }),
    ],
    extras: [
      {
        nombre: "El mapa completo",
        para: "Tu visión regional y lo que te protege",
        preguntas: [
          una("5_1", "circulo_3", "¿Qué tan grande puede llegar a ser?", "Latinoamérica: 2,3 millones de vacantes técnicas", { guion: false }),
          una("5_2", "competidor_2", "¿Qué otra alternativa existe?", "Los institutos privados", { guion: false, linea: true }),
          una("5_2", "barrera", "¿Qué no te pueden copiar fácilmente?", "Llevamos 3 años construyendo la red de 340 empresas aliadas", { guion: false }),
        ],
      },
    ],
  },
  {
    numero: 6,
    preguntas: [
      una("6_1", "cliente", "¿Quién te paga?", "los estudiantes, y también las empresas que los contratan", { inicio: () => "Nos pagan", linea: true }),
      {
        clave: "precio",
        titulo: () => "¿Cuánto paga y cada cuánto?",
        campos: [
          { ej: "6_1", id: "precio", etiqueta: "Precio", ejemplo: "1,6 millones de pesos", linea: true },
          { ej: "6_1", id: "frecuencia", etiqueta: "Cada cuánto", ejemplo: "por curso, en cuotas", linea: true },
        ],
        armar: (c) => {
          const p = sinPunto(c.v("6_1", "precio"));
          const f = sinPunto(c.v("6_1", "frecuencia"));
          return p ? `El precio es ${p}${f ? `, ${f.charAt(0).toLowerCase() + f.slice(1)}` : ""}.` : "";
        },
      },
      {
        clave: "cac",
        titulo: () => "¿Cuánto cuesta conseguir un cliente y cuánto te deja?",
        ayuda: () =>
          "Divide lo que gastas al mes en ventas y publicidad por los clientes nuevos de ese mes. Si aún no lo sabes, sáltala.",
        parrafo: true,
        campos: [
          { ej: "6_2", id: "cac", etiqueta: "Conseguirlo cuesta", ejemplo: "42.000 pesos", linea: true },
          { ej: "6_2", id: "ltv", etiqueta: "En total te deja", ejemplo: "2,1 millones", linea: true },
        ],
        armar: (c) => {
          const a = sinPunto(c.v("6_2", "cac"));
          const b = sinPunto(c.v("6_2", "ltv"));
          const r = relacion(c);
          if (a && b) return `Conseguir un cliente nos cuesta ${a} y nos deja ${b}.${r ? ` La relación es de ${r}.` : ""}`;
          return a ? `Conseguir un cliente nos cuesta ${a}.` : b ? `Cada cliente nos deja ${b}.` : "";
        },
      },
      una("6_2", "escala_sin_costo", "¿Qué parte crece sin que gastes más?", "El contenido se crea una vez y lo usan todos los estudiantes", { parrafo: true }),
    ],
    extras: [
      {
        nombre: "Más sobre tus ingresos",
        para: "Para las preguntas difíciles de un inversionista",
        preguntas: [
          una("6_1", "fuentes_multiples", "Si tienes varias fuentes de ingreso, ¿cuánto pesa cada una?", "60% estudiantes, 40% empresas", { guion: false }),
          una("6_2", "ratio_contexto", "¿Cómo se compara tu relación con la de tu industria?", "En educación lo habitual es 3 a 1", { guion: false }),
        ],
      },
    ],
  },
  {
    numero: 7,
    preguntas: [
      una("7_1", "monto", "¿Qué necesitas, y cuánto?", "1,2 millones de dólares", {
        inicio: () => "Buscamos",
        ayuda: () => "Dinero, clientes o alianzas: una sola cosa y con un número. Dilo en voz alta hasta que salga natural.",
        linea: true,
        aviso: (c) => (/\bentre\b|\d\s*(a|-|y)\s*\$?\d/i.test(c.v("7_1", "monto")) ? "Elige un número, no un rango. Un rango suena a duda." : null),
      }),
      {
        clave: "usos",
        titulo: () => "¿En qué lo vas a usar?",
        ayuda: () => "Hasta tres destinos que sumen 100%.",
        si: pideDinero,
        filas: true,
        parrafo: true,
        campos: [1, 2, 3].flatMap((i) => [
          { ej: "7_1", id: `cat_${i}_nombre`, etiqueta: `Destino ${i}`, ejemplo: ["expansión a México y Perú", "tecnología", "equipo"][i - 1], linea: true },
          { ej: "7_1", id: `cat_${i}_porcentaje`, etiqueta: "%", ejemplo: ["50", "30", "20"][i - 1], linea: true, numero: true },
        ]),
        armar: (c) => {
          const pasado = sumaUsos(c) > 100;
          const xs = [1, 2, 3]
            .map((i) => [sinPunto(c.v("7_1", `cat_${i}_nombre`)), c.v("7_1", `cat_${i}_porcentaje`).match(/\d+([.,]\d+)?/)?.[0]] as const)
            .filter(([n]) => n)
            .map(([n, p], k) => {
              const nn = /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : n;
              return p && !pasado ? `el ${p}%${k ? "" : " va"} a ${nn}` : nn;
            });
          return xs.length ? punto(pasado ? `Lo usaremos en ${lista(xs)}` : mayuscula(lista(xs))) : "";
        },
        aviso: (c) => {
          const s = sumaUsos(c);
          if (!s || s === 100) return null;
          return s < 100 ? `Llevas ${s}%. Te falta asignar ${100 - s}%.` : `Suma ${s}%. Baja ${s - 100} puntos para llegar a 100%. Mientras tanto no ponemos los porcentajes en tu guión.`;
        },
      },
      {
        clave: "metrica_1",
        titulo: () => "¿Qué habrás logrado en 18 meses?",
        ayuda: () => "Dos resultados que se puedan medir.",
        parrafo: true,
        campos: [
          { ej: "7_1", id: "metrica_1", etiqueta: "Primer resultado", ejemplo: "15.000 graduados", linea: true },
          { ej: "7_1", id: "metrica_2", etiqueta: "Segundo resultado", ejemplo: "4 millones de dólares en ventas al año", linea: true },
        ],
        armar: (c) => {
          const xs = ["metrica_1", "metrica_2"].map((k) => sinPunto(c.v("7_1", k))).filter(Boolean);
          return xs.length ? `Con esto, en 18 meses llegaremos a ${lista(xs)}.` : "";
        },
      },
    ],
    extras: [
      {
        nombre: "El detalle de tu petición",
        para: "Para responder sin improvisar",
        preguntas: [
          una("7_1", "por_que_monto", "¿Por qué ese número y no otro?", "Es lo que necesitamos para llegar al punto de equilibrio en 18 meses", { guion: false }),
          ...[1, 2, 3].map((i) =>
            una("7_1", `cat_${i}_detalle`, (c) => `¿Qué harás exactamente con ${c.v("7_1", `cat_${i}_nombre`) ? `"${sinPunto(c.v("7_1", `cat_${i}_nombre`))}"` : `el destino ${i}`}?`, "Abrir en Ciudad de México y Lima", { guion: false, si: pideDinero }),
          ),
          una("7_1", "metrica_3", "¿Un tercer resultado?", "Llegar al punto de equilibrio", { guion: false, linea: true }),
        ],
      },
    ],
  },
  {
    numero: 8,
    preguntas: [
      {
        clave: "fundador_1_nombre",
        titulo: (c) => `¿Quién lidera ${c.startup}?`,
        campos: [
          { ej: "8_1", id: "fundador_1_nombre", etiqueta: "Nombre", ejemplo: "Valentina", linea: true },
          { ej: "8_1", id: "fundador_1_rol", etiqueta: "Rol", ejemplo: "CEO", linea: true },
        ],
        armar: (c) => {
          const n = nombrePropio(c.v("8_1", "fundador_1_nombre"));
          const r = sinPunto(c.v("8_1", "fundador_1_rol"));
          const yo = esYo(c, "fundador_1_nombre");
          return n ? (r || yo ? presentar(c, n, r, yo) : `${n} lidera ${c.startup}.`) : "";
        },
      },
      una("8_1", "fundador_1_experiencia", (c) => (esYo(c, "fundador_1_nombre") ? "¿Qué hiciste antes que sirva para esto?" : `¿Qué hizo antes ${nombrePropio(c.v("8_1", "fundador_1_nombre")) || "esa persona"} que sirva para esto?`), "4 años como directora de operaciones en Platzi", {
        inicio: (c) => (esYo(c, "fundador_1_nombre") ? "Traigo" : "Trae"),
        ayuda: () => "Solo lo que ayuda a resolver este problema. El currículum completo no.",
      }),
      {
        clave: "fundador_2_nombre",
        titulo: () => "¿Quién más está en el equipo?",
        ayuda: () => "Si trabajas sin socios por ahora, sáltala.",
        parrafo: true,
        campos: [
          { ej: "8_1", id: "fundador_2_nombre", etiqueta: "Nombre", ejemplo: "Andrés", linea: true },
          { ej: "8_1", id: "fundador_2_rol", etiqueta: "Rol", ejemplo: "COO", linea: true },
          { ej: "8_1", id: "fundador_2_experiencia", etiqueta: "¿Qué trae?", ejemplo: "8 años en Siemens coordinando capacitación técnica", linea: true },
        ],
        armar: (c) => {
          const n = nombrePropio(c.v("8_1", "fundador_2_nombre"));
          const yo = !esYo(c, "fundador_1_nombre") && esYo(c, "fundador_2_nombre");
          const r = sinPunto(c.v("8_1", "fundador_2_rol"));
          const e = c.v("8_1", "fundador_2_experiencia");
          if (!n) return "";
          if (yo) return [presentar(c, n, r, true), frase("Traigo", e)].filter(Boolean).join(" ");
          return [r ? `${n} es ${r}.` : e ? "" : `${n} también está en el equipo.`, e ? frase(r ? "Trae" : `${n} trae`, e) : ""].filter(Boolean).join(" ");
        },
      },
      una("8_2", "complementariedad", "¿Por qué funcionan bien juntos?", "Una sabe escalar programas y el otro conoce la industria por dentro", {
        parrafo: true,
        si: (c) => !!c.v("8_1", "fundador_2_nombre").trim(),
        aviso: (c) => (/amig[oa]s/i.test(c.v("8_2", "complementariedad")) ? "Ser amigos no convence. Cuenta qué sabe hacer cada persona." : null),
      }),
      una("8_2", "rol_faltante", "¿A quién te falta sumar?", "una persona de ventas con red en México", {
        inicio: () => "Nos falta",
        ayuda: () => "Decirlo muestra que conoces tus límites.",
        parrafo: true,
        linea: true,
      }),
    ],
    extras: [
      {
        nombre: "Más sobre el equipo",
        para: "Una tercera persona, su historia y el plan para crecer",
        preguntas: [
          {
            clave: "fundador_3_nombre",
            titulo: () => "¿Hay una tercera persona fundadora?",
            campos: [
              { ej: "8_1", id: "fundador_3_nombre", etiqueta: "Nombre", ejemplo: "Camila", linea: true },
              { ej: "8_1", id: "fundador_3_rol", etiqueta: "Rol", ejemplo: "CTO", linea: true },
              { ej: "8_1", id: "fundador_3_experiencia", etiqueta: "¿Qué trae?", ejemplo: "Lideró un equipo en Rappi", linea: true },
            ],
          },
          una("8_2", "como_conocieron", "¿Cómo se conocieron y hace cuánto trabajan juntos?", "En un programa del BID en 2021. Llevamos 3 años juntos.", { guion: false }),
          una("8_2", "plan_reclutamiento", "¿Cómo vas a encontrar a quien falta?", "Ya hablamos con dos candidatos", { guion: false }),
        ],
      },
    ],
  },
  {
    numero: 9,
    preguntas: [
      una("9_1", "protagonista_hoy", (c) => `¿Cómo está ${c.prota} hoy?`, "gana tres veces más que hace un año y paga la universidad de su hermana", {
        inicio: (c) => `Hoy ${c.prota}`,
        ayuda: () => "Vuelve a la persona del comienzo. Así se cierra la historia.",
      }),
      una("9_1", "mundo_diferente", "Si te va bien, ¿qué cambia en el mundo?", "Millones de jóvenes consiguen un buen trabajo técnico sin endeudarse", { parrafo: true }),
      una("9_1", "siguiente_paso", "¿Qué quieres que hagan ahora?", "una llamada de 30 minutos esta semana", {
        inicio: () => "El siguiente paso es",
        ayuda: () => "Una acción concreta y con fecha.",
        parrafo: true,
        linea: true,
        aviso: (c) => (/gracias|preguntas\?/i.test(c.v("9_1", "siguiente_paso")) ? "No cierres con 'gracias' ni '¿preguntas?'. Cierra pidiendo algo." : null),
      }),
      una("9_1", "facilitar", "¿Cómo se lo haces fácil?", "Les mando tres horarios apenas terminemos"),
    ],
    extras: [
      {
        nombre: "La escala de tu visión",
        para: "Cuántas personas podrían vivir ese cambio",
        preguntas: [una("9_1", "escala_vision", (c) => `¿Cuántas personas podrían vivir lo que vivió ${c.prota}?`, "2,3 millones de vacantes en Latinoamérica esperan a alguien como Carlos", { guion: false })],
      },
    ],
  },
];

export const CIERRES: Record<number, string> = {
  1: "El problema ya tiene cara. Ahora viene la solución.",
  2: "La solución existe. Falta explicar por qué solo tú.",
  3: "Terminaste el primer acto. Ahora vienen los números.",
  4: "Los números hablan. Falta mostrar hasta dónde llegas.",
  5: "El mapa está listo. Ahora, cómo ganas dinero.",
  6: "Terminaste el segundo acto. Ahora viene la petición.",
  7: "Pediste con claridad. Falta presentar al equipo.",
  8: "El equipo está listo. Solo queda el cierre.",
  9: "Tu pitch ya tiene sus nueve bloques.",
};

export const acto = (n: number) => (n <= 3 ? 1 : n <= 6 ? 2 : 3);
export const TONOS = ["", "Emoción", "Razón", "Emoción"];
export const titulo = (nombre: string) => mayuscula(nombre.toLowerCase());
export const palabras = (t: string) => t.trim().split(/\s+/).filter(Boolean).length;

export function contexto(startup: string, secciones: Secciones, persona = ""): Contexto {
  const v = (ej: string, id: string) => {
    const x = secciones[Number(ej.split("_")[0])]?.exercises?.[ej]?.[id];
    return typeof x === "string" ? x : "";
  };
  return { startup: startup.trim() || "tu startup", v, persona, prota: nombrePropio(v("1_3", "nombre")) || "tu protagonista" };
}

export const bloqueGuion = (n: number) => guion[n - 1];
export const visibles = (n: number, c: Contexto) => bloqueGuion(n).preguntas.filter((q) => !q.si || q.si(c));
/** Lo que se copió solo desde otro bloque no cuenta como respuesta */
export const respondida = (q: Pregunta, c: Contexto) => q.campos.some((f) => c.v(f.ej, f.id).trim() && c.v(f.ej, f.id) !== f.defecto?.(c));
export const pendientes = (n: number, c: Contexto) => visibles(n, c).filter((q) => !respondida(q, c)).length;
/** Grupos opcionales, sin las preguntas que no corresponden */
export const extrasDe = (n: number, c: Contexto): GrupoExtra[] =>
  bloqueGuion(n).extras.map((g) => ({ ...g, preguntas: g.preguntas.filter((q) => !q.si || q.si(c)) }));

/** Lo que se le envía a la IA: solo respuestas con texto y de preguntas que la persona ve */
export function respuestasVisibles(n: number, c: Contexto): Record<string, ExerciseData> {
  const out: Record<string, ExerciseData> = {};
  for (const q of [...visibles(n, c), ...extrasDe(n, c).flatMap((g) => g.preguntas)])
    for (const f of q.campos) {
      const x = c.v(f.ej, f.id).trim();
      if (x) (out[f.ej] ??= {})[f.id] = x;
    }
  return out;
}

/** Texto del bloque armado solo con las respuestas de la persona */
export function armarBloque(n: number, c: Contexto): string {
  let t = "";
  for (const q of visibles(n, c)) {
    const linea = q.armar?.(c) ?? "";
    if (linea) t += (t ? (q.parrafo ? "\n\n" : " ") : "") + linea;
  }
  // Quien usó la versión anterior puede tener su historia ya escrita en el bloque 2
  return t || (n === 2 ? c.v("2_1", "historia_generada").trim() : "");
}

export function avance(c: Contexto) {
  let hechas = 0;
  let total = 0;
  for (const b of guion) {
    const qs = visibles(b.numero, c);
    total += qs.length;
    hechas += qs.filter((q) => respondida(q, c)).length;
  }
  return { hechas, total };
}

/** Texto vigente de un bloque: lo que la persona editó o, si no tocó el texto, lo que sale de sus respuestas */
export function textoBloque(n: number, c: Contexto, escrito: string): string {
  if (escrito.trim() && escrito !== c.v(`${n}_guion`, "texto")) return escrito;
  return armarBloque(n, c) || escrito;
}
