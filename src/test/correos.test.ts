import { describe, expect, it } from "vitest";
import { armarCorreo } from "../../supabase/functions/seguimiento/correos";

const d = { nombre: "Carla Soto", startup: "Ferretería Fácil", bloque: 4, baja: "https://startupsdepelicula.com/baja?t=x" };
describe("correos de seguimiento", () => {
  it("arma los tres con nombre, startup y baja", () => {
    for (const tipo of ["bienvenida", "a_medias", "terminado"] as const) {
      const c = armarCorreo({ ...d, tipo });
      expect(c.asunto).toContain("Ferretería Fácil");
      expect(c.texto).toContain("Hola, Carla:");
      expect(c.html).toContain(d.baja);
      expect(c.html + c.texto).not.toMatch(/undefined|\{|null/);
    }
  });
  it("nombra el bloque pendiente", () => expect(armarCorreo({ ...d, tipo: "a_medias" }).texto).toContain('"La tracción"'));
  it("no deja pasar HTML ni saltos de línea en el asunto", () => {
    const c = armarCorreo({ ...d, tipo: "bienvenida", nombre: "", startup: "<img src=x>\nBcc: a@b.cl" });
    expect(c.html).not.toContain("<img");
    expect(c.asunto).not.toContain("\n");
    expect(c.texto).toMatch(/^Hola:/);
  });
});
