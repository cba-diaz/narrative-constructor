import { describe, expect, it, vi } from "vitest";
import { MODELO_CLOUDFLARE, armarMensajes, limpiar, pedirTexto } from "../../supabase/functions/generate-block-draft/ia";
import { blocks } from "@/data/blocks";

const env = (o: Record<string, string>) => (n: string) => o[n];
const TODO = { CLOUDFLARE_ACCOUNT_ID: "cuenta", CLOUDFLARE_AI_TOKEN: "t", LOVABLE_API_KEY: "l" };
const bien = (t: string) => new Response(JSON.stringify({ choices: [{ message: { content: t } }] }));
// jsdom no trae AbortSignal.timeout; el servidor sí
AbortSignal.timeout ??= () => new AbortController().signal;
const M = [{ role: "user" as const, content: "hola" }];

describe("IA del constructor", () => {
  it("usa Cloudflare primero", async () => {
    const f = vi.fn(async () => bien("Texto."));
    expect(await pedirTexto(M, env(TODO), f as unknown as typeof fetch)).toBe("Texto.");
    expect(f).toHaveBeenCalledTimes(1);
    const [url, op] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("api.cloudflare.com");
    expect(JSON.parse(op.body as string).model).toBe(MODELO_CLOUDFLARE);
  });
  it("pasa a Lovable si Cloudflare agotó la cuota, falla o responde vacío", async () => {
    for (const malo of [() => new Response("", { status: 429 }), () => { throw new Error("red"); }, () => bien("<think>sin cerrar")]) {
      const f = vi.fn(async (u: string) => (u.includes("cloudflare") ? malo() : bien("Respaldo.")));
      expect(await pedirTexto(M, env(TODO), f as unknown as typeof fetch)).toBe("Respaldo.");
    }
  });
  it("sin proveedores que respondan devuelve null", async () => {
    expect(await pedirTexto(M, env({}))).toBeNull();
    expect(await pedirTexto(M, env(TODO), (async () => new Response("", { status: 402 })) as typeof fetch)).toBeNull();
  });
  it("limpia razonamientos, títulos y comillas", () => {
    expect(limpiar('<think>a</think>\n## El problema\n\n"Carlos tiene **24** años."')).toBe("Carlos tiene 24 años.");
    expect(limpiar(null)).toBe("");
  });
  it("el pedido lleva las respuestas y no inventa protagonista", () => {
    const [s, u] = armarMensajes(1, { "1_3": { nombre: "Carla", ciudad: "" } }, blocks[0]);
    expect(s.content).toContain("NO inventes datos");
    expect(u.content).toContain("nombre: Carla");
    expect(u.content).not.toContain("ciudad");
    expect(u.content).not.toContain("Protagonista");
  });
});
