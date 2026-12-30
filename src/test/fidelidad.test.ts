import { describe, expect, it, vi } from "vitest";
import { blocks } from "@/data/blocks";
import { contexto, respuestasVisibles } from "@/data/guion";
import type { PitchData } from "@/hooks/usePitchStore";
import { revisar } from "@/lib/fidelidad";
import { DatosCambiados, LimiteDiario, generateBlockDraft, pedido } from "@/lib/generateBlockDraft";
import { renombrar } from "@/lib/renombrar";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

const GUION = "HiPitch entrena a fundadores. Con eso, Camila va a presentar en 3 minutos y el jurado va a repetir de memoria.";

describe("revisar", () => {
  it("detecta el día que nadie escribió", () => {
    expect(revisar("Partió el 14 de julio de 2020.", "Partió en julio del 2020.", "", "X").inventados).toEqual(["14"]);
  });
  it("detecta cifras del ejemplo y meses nuevos, y acepta otro formato del mismo número", () => {
    expect(revisar("El 60% viene de estudiantes desde marzo.", "Nos pagan los fundadores.", "", "X").inventados).toEqual(["60", "marzo"]);
    expect(revisar("Hay 47.000 vacantes.", "Hay 47,000 vacantes.", "", "X").inventados).toEqual([]);
  });
  it("detecta el futuro dado por cumplido y el nombre que falta", () => {
    const r = revisar("Entrenamos a fundadores. Camila presentó en 3 minutos y el jurado repitió todo.", GUION, "", "HiPitch");
    expect(r.dudas).toHaveLength(2);
    expect(revisar("HiPitch entrena a fundadores. Camila presentará en 3 minutos y el jurado va a repetir todo.", GUION, "", "HiPitch").dudas).toEqual([]);
  });
  it("detecta que sacó a la protagonista", () => {
    expect(revisar("HiPitch entrena a fundadores. El fundador va a presentar en 3 minutos y el jurado va a repetir todo.", GUION, "", "HiPitch").dudas).toEqual(["Sacó de tu texto: Camila."]);
  });
  it("detecta nombres propios nuevos", () => {
    expect(revisar("HiPitch entrena a fundadores en Lima.", "HiPitch entrena a fundadores.", "", "HiPitch").dudas[0]).toContain("Lima");
  });
});

describe("generateBlockDraft", () => {
  const con = (...xs: (string | Error)[]) => vi.fn(async () => { const x = xs.shift()!; if (x instanceof Error) throw x; return x; });
  const correr = (f: ReturnType<typeof con>) => generateBlockDraft(2, { "2_1": { que_hace: "entrena" } }, blocks[1], GUION, "HiPitch", f);
  const BUENA = "HiPitch entrena a fundadores. Camila va a presentar en 3 minutos y el jurado va a repetir todo.";
  it("no manda el ejemplo del libro ni obliga a rellenar", () => {
    const p = pedido(6, {}, blocks[5], GUION, "HiPitch");
    expect(JSON.stringify(p)).not.toContain("60%");
    expect(p.block.palabrasMin).toBeLessThan(21);
  });
  it("entrega a la primera si está bien", async () => {
    const f = con(BUENA);
    expect(await correr(f)).toEqual({ texto: BUENA, dudas: [] });
    expect(f).toHaveBeenCalledTimes(1);
  });
  it("pide otra si inventó y no ofrece una versión con datos falsos", async () => {
    expect((await correr(con(BUENA + " Son 60.", BUENA))).texto).toBe(BUENA);
    await expect(correr(con(BUENA + " Son 60.", BUENA + " Son 40."))).rejects.toBeInstanceOf(DatosCambiados);
    await expect(correr(con(BUENA + " Son 60.", new LimiteDiario()))).rejects.toBeInstanceOf(LimiteDiario);
  });
  it("avisa si solo quedan dudas", async () => {
    const mala = "HiPitch entrena a fundadores. Camila presentó en 3 minutos.";
    expect((await correr(con(mala, new LimiteDiario()))).dudas).toHaveLength(1);
  });
});

describe("respuestasVisibles", () => {
  it("no manda respuestas borradas ni de preguntas que ya no se ven", () => {
    const s = { 4: { exercises: { "4_1": { tipo_metrica: "sin_traccion", numero_hoy: "60", crecimiento: "20%", validacion: "Un piloto", logro_reciente: " ", hito_1_fecha: "Marzo 2024" }, "4_guion": { texto: "viejo" } } } };
    expect(respuestasVisibles(4, contexto("X", s))).toEqual({ "4_1": { tipo_metrica: "sin_traccion", validacion: "Un piloto", hito_1_fecha: "Marzo 2024" } });
  });
});

describe("renombrar", () => {
  const base = { userName: "Ana", startupName: "HiPitch", blocks: { 1: "HiPitch ayuda. HiPitchers no." }, sections: { 2: { exercises: { "2_guion": { texto: "HiPitch va." } }, currentStep: 1, completado: false } }, pitchKit: { 1: { content: "Con HiPitch.", savedAt: "x", wordCount: 2 } } } as unknown as PitchData;
  it("cambia el nombre en textos y respuestas, sin tocar otras palabras", () => {
    const r = renombrar(base, " $& Nova ");
    expect(r.startupName).toBe("$& Nova");
    expect(r.blocks[1]).toBe("$& Nova ayuda. HiPitchers no.");
    expect(r.sections[2].exercises["2_guion"].texto).toBe("$& Nova va.");
    expect(r.sections[2].currentStep).toBe(1);
    expect(r.pitchKit[1].content).toBe("Con $& Nova.");
  });
  it("no toca los textos si el nombre era una palabra corriente, ni acepta vacío", () => {
    const r = renombrar({ ...base, startupName: "casa", blocks: { 1: "Vive en su casa" } }, "Nido");
    expect([r.startupName, r.blocks[1]]).toEqual(["Nido", "Vive en su casa"]);
    expect(renombrar(base, "  ")).toBe(base);
  });
});
