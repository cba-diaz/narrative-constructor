import { describe, expect, it } from "vitest";
import { aNumero, armarBloque, avance, contexto, frase, guion, nombrePropio, pendientes, visibles } from "@/data/guion";

const tecnicoYa = () => {
  const s: Record<number, { exercises: Record<string, Record<string, string>> }> = {};
  for (const b of guion) for (const q of b.preguntas) for (const f of q.campos) {
    if (f.opciones || f.id === "validacion" || f.id === "otra_metrica") continue;
    ((s[b.numero] ??= { exercises: {} }).exercises[f.ej] ??= {})[f.id] = f.ejemplo;
  }
  s[4].exercises["4_1"].tipo_metrica = "usuarios";
  return contexto("TécnicoYa", s);
};

describe("frase", () => {
  it("no repite el inicio si la persona lo volvió a escribir", () => {
    expect(frase("Carlos quiere", "Quiere ser técnico")).toBe("Carlos quiere ser técnico.");
    expect(frase("Nosotros", "Nosotros somos los únicos")).toBe("Nosotros somos los únicos.");
    expect(frase("Hoy Carlos", "Carlos gana más.")).toBe("Hoy Carlos gana más.");
  });
  it("respeta los nombres propios y vacíos", () => {
    expect(frase("El problema es que", "Marta no duerme")).toBe("El problema es que Marta no duerme.");
    expect(frase("El problema es que", "  ")).toBe("");
  });
});

describe("aNumero", () => {
  it("lee formatos latinos y estadounidenses", () => {
    expect(["2,340", "2.340", "1,6 millones", "42 mil", "$4,186 USD", "0,5", "$1.200.000", "nada"].map(aNumero)).toEqual([
      2340, 2340, 1.6e6, 42000, 4186, 0.5, 1.2e6, null,
    ]);
  });
});

describe("armarBloque", () => {
  it("arma los nueve bloques del ejemplo", () => {
    const c = tecnicoYa();
    const t = guion.map((b) => armarBloque(b.numero, c));
    if (process.env.VER) console.log(t.map((x, i) => `[${i + 1}] ${x}`).join("\n\n"));
    t.forEach((x) => expect(x).not.toMatch(/undefined|tu startup| {2}|\.\./));
    expect(t[0]).toContain("Carlos tiene 24 años. Es mesero y vive en Medellín, Colombia.");
    expect(t[3]).toContain("En 18 meses pasamos de 50 a 2.340 usuarios activos. Es un crecimiento de 4580%.");
    expect(t[5]).toContain("La relación es de 50 a 1.");
    expect(t[6]).toContain("El 50% va a expansión a México y Perú, el 30% a tecnología y el 20% a equipo.");
  });
  it("adapta el bloque 4 a quien todavía no tiene clientes", () => {
    const c = contexto("X", { 4: { exercises: { "4_1": { tipo_metrica: "sin_traccion", validacion: "Hicimos 40 entrevistas", numero_hoy: "9" } } } });
    expect(visibles(4, c).map((q) => q.clave)).toEqual(["tipo_metrica", "validacion", "logro_reciente", "senal_crecimiento"]);
    expect(armarBloque(4, c)).toBe("Hasta ahora hicimos 40 entrevistas.");
  });
  it("no falla con datos vacíos", () => {
    const c = contexto("", {});
    guion.forEach((b) => expect(armarBloque(b.numero, c)).toBe(""));
    expect(avance(c).hechas).toBe(0);
  });
  it("no repite ids dentro de un bloque", () => {
    for (const b of guion) {
      const ids = [...b.preguntas, ...b.extras.flatMap((g) => g.preguntas)].flatMap((q) => q.campos.map((f) => f.ej + f.id));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

describe("errores de la auditoría", () => {
  const con = (n: number, ej: string, r: Record<string, string>, persona = "") => contexto("HiPitch", { [n]: { exercises: { [ej]: r } } }, persona);
  it("no pone en el guión una edad imposible y la avisa", () => {
    const c = con(1, "1_3", { nombre: "camila", edad: "500" });
    expect(armarBloque(1, c)).toBe("Esta es la historia de Camila.");
    expect(guion[0].preguntas[0].aviso!(c)).toContain("edad");
    expect(guion[0].preguntas[0].aviso!(con(1, "1_3", { edad: "30" }))).toBeNull();
  });
  it("no pone porcentajes que suman más de 100", () => {
    const r = { monto: "50 mil dólares", cat_1_nombre: "Ventas", cat_1_porcentaje: "90", cat_2_nombre: "equipo", cat_2_porcentaje: "60" };
    expect(armarBloque(7, con(7, "7_1", r))).toBe("Buscamos 50 mil dólares.\n\nLo usaremos en ventas y equipo.");
  });
  it("pregunta en qué se usa el dinero solo si pide dinero", () => {
    const usos = (monto: string) => visibles(7, con(7, "7_1", { monto })).some((q) => q.clave === "usos");
    expect(["", "1,2 millones de dólares", "$500.000", "50 UF", "300 mil para crecer", "200.000", "un millón", "USD 40k", "2 millones"].map(usos)).not.toContain(false);
    expect(["10 aceleradoras que entrenen a su cohorte", "100 mil usuarios", "una alianza con un banco", "5 clientes piloto"].map(usos)).not.toContain(true);
  });
  it("presenta en primera persona a quien escribe", () => {
    const r = { fundador_1_nombre: "Sebastián Díaz", fundador_1_rol: "fundador", fundador_1_experiencia: "15 años entrenando", fundador_2_nombre: "ana", fundador_2_rol: "COO" };
    expect(armarBloque(8, con(8, "8_1", r, "sebastian diaz mery"))).toBe("Yo soy Sebastián Díaz, fundador de HiPitch. Traigo 15 años entrenando.\n\nAna es COO.");
    expect(armarBloque(8, con(8, "8_1", r, "Ana Rojas"))).toBe("Sebastián Díaz es fundador. Trae 15 años entrenando.\n\nYo soy Ana, COO de HiPitch.");
    expect(armarBloque(8, con(8, "8_1", r, "Sebastián Pérez"))).toContain("Sebastián Díaz es fundador.");
  });
  it("no deja un Porque suelto", () => {
    expect(armarBloque(4, con(4, "4_1", { senal_crecimiento: "Porque hay lista de espera" }))).toBe("Vamos a seguir creciendo porque hay lista de espera.");
    expect(armarBloque(4, con(4, "4_1", { senal_crecimiento: "Tenemos lista de espera" }))).toBe("Vamos a seguir creciendo porque tenemos lista de espera.");
    expect(frase("Nosotros", "Porque somos los únicos")).toBe("Nosotros somos los únicos.");
  });
  it("no escribe el mercado con lo copiado de otro bloque", () => {
    const s = { 3: { exercises: { "3_1": { competidor_nombre: "Platzi" } } }, 5: { exercises: { "5_2": { competidor_principal: "Platzi" } as Record<string, string> } } };
    expect([armarBloque(5, contexto("X", s)), pendientes(5, contexto("X", s))]).toEqual(["", 5]);
    s[5].exercises["5_2"].competidor_debilidad = "no da empleo";
    expect(armarBloque(5, contexto("X", s))).toBe("Competimos con Platzi, que no da empleo.");
  });
  it("arregla los nombres en minúscula sin tocar descripciones ni marcas", () => {
    expect(["jaime", "maría de los ángeles", "un panadero", "iPhone", "santiago, chile"].map(nombrePropio)).toEqual(["Jaime", "María de los Ángeles", "un panadero", "iPhone", "Santiago, Chile"]);
  });
});
