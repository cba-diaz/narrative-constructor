import { describe, expect, it } from "vitest";
import { FILTROS, aCsv, armarContactos } from "@/lib/contactos";

const perfil = (id: string, n: string, f: string) => ({ user_id: id, full_name: n, email: `${id}@example.com`, created_at: f });
const lleno = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [n, `Texto ${n}`]));
const lista = armarContactos(
  [perfil("a", "Ana", "2026-12-01T12:00:00Z"), perfil("b", '=HYPERLINK("x")', "2026-12-03T12:00:00Z"), perfil("c", "Caro", "2026-12-02T12:00:00Z")],
  [{ user_id: "a", user_name: "Ana", startup_name: "Uno; SpA", blocks: lleno, sections: {}, pitch_kit: {}, updated_at: "2026-12-05T12:00:00Z" }],
  [
    { user_id: "a", marketing_opt_in: false, accepted_at: "2026-12-01T12:00:00Z", revoked_at: null },
    { user_id: "a", marketing_opt_in: true, accepted_at: "2026-12-04T12:00:00Z", revoked_at: null },
    { user_id: "c", marketing_opt_in: true, accepted_at: "2026-12-02T12:00:00Z", revoked_at: "2026-12-03T12:00:00Z" },
  ],
);

describe("contactos", () => {
  it("incluye a quien no empezó su pitch, del más nuevo al más antiguo", () => expect(lista.map((c) => c.id)).toEqual(["b", "c", "a"]));
  it("manda la autorización más reciente y no cuenta la retirada", () => expect(lista.filter(FILTROS.permiso.pasa).map((c) => c.id)).toEqual(["a"]));
  it("cuenta los bloques terminados", () => expect(lista.map((c) => c.bloques)).toEqual([0, 0, 9]));
  it("el CSV neutraliza fórmulas y respeta punto y coma dentro del texto", () => {
    const csv = aCsv(lista);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
    expect(csv).toContain('"Uno; SpA"');
    expect(csv.split("\r\n")).toHaveLength(4);
  });
});
