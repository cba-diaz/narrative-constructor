import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { armarCorreo } from "./correos.ts";
import type { Tipo } from "./correos.ts";

const DE = "Sebastián Díaz Mesa <hola@startupsdepelicula.com>";
const RESPUESTAS = "hola@kamino.cl";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const POR_VUELTA = 20;

const CORS = {
  "Access-Control-Allow-Origin": "https://startupsdepelicula.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};
const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, "Content-Type": "application/json" } });

interface Pendiente {
  id: string;
  tipo: Tipo;
  correo: string;
  nombre: string;
  startup: string;
  bloque: number;
  token: string;
}

async function enviar(x: Pendiente, clave: string, base: string): Promise<{ id?: string; error?: string }> {
  const m = armarCorreo({ ...x, baja: `https://startupsdepelicula.com/baja?t=${x.token}` });
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      // Con la misma llave, Resend no envía dos veces aunque se reintente
      headers: { Authorization: `Bearer ${clave}`, "Content-Type": "application/json", "Idempotency-Key": `seguimiento-${x.id}` },
      body: JSON.stringify({
        from: DE,
        to: [x.correo],
        reply_to: RESPUESTAS,
        subject: m.asunto,
        html: m.html,
        text: m.texto,
        headers: {
          "List-Unsubscribe": `<${base}/functions/v1/seguimiento?baja=${x.token}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      }),
      signal: AbortSignal.timeout(10000),
    });
    const j = await r.json().catch(() => ({}));
    return r.ok ? { id: j.id } : { error: `Resend ${r.status}: ${j.name ?? ""}` };
  } catch (e) {
    return { error: e instanceof Error ? e.name : "error de red" };
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return responder({ error: "Método no permitido" }, 405);
  const base = Deno.env.get("SUPABASE_URL") ?? "";
  const db = createClient(base, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");

  try {
    // Baja: la usan la página /baja y el botón de baja de Gmail y otros. Basta el código del correo.
    const baja = new URL(req.url).searchParams.get("baja");
    if (baja !== null) {
      if (!UUID.test(baja)) return responder({ error: "Enlace inválido" }, 400);
      const { data, error } = await db.rpc("dar_de_baja_correos", { p_token: baja });
      if (error) throw error;
      return data ? responder({ ok: true }) : responder({ error: "Enlace inválido" }, 404);
    }

    const { data: autorizado } = await db.rpc("clave_seguimiento_ok", { p_clave: req.headers.get("x-seguimiento") ?? "" });
    if (autorizado !== true) return responder({ error: "Unauthorized" }, 401);
    const clave = Deno.env.get("RESEND_API_KEY")?.trim();
    if (!clave) return responder({ error: "Falta RESEND_API_KEY" }, 503);

    // Prueba: los tres correos, con datos inventados, solo a una cuenta administradora
    const cuerpo = await req.json().catch(() => ({}));
    if (cuerpo.prueba) {
      const { data: esAdmin } = await db.rpc("correo_es_admin", { p_correo: String(cuerpo.prueba) });
      if (esAdmin !== true) return responder({ error: "La prueba solo va a administradores" }, 403);
      const r = [];
      for (const tipo of ["bienvenida", "a_medias", "terminado"] as Tipo[]) {
        r.push({ tipo, ...(await enviar({ id: crypto.randomUUID(), tipo, correo: String(cuerpo.prueba), nombre: "Carla Prueba", startup: "Ferretería Fácil", bloque: 4, token: "00000000-0000-4000-8000-000000000000" }, clave, base)) });
      }
      return responder({ prueba: r });
    }

    const { data: lista, error } = await db.rpc("tomar_correos", { p_limite: POR_VUELTA });
    if (error) throw error;
    let enviados = 0;
    for (const x of (lista ?? []) as Pendiente[]) {
      const r = await enviar(x, clave, base);
      if (r.id) enviados++;
      await db
        .from("correos_seguimiento")
        .update(r.id ? { estado: "enviado", resend_id: r.id, enviado_at: new Date().toISOString(), error: null } : { estado: "fallido", error: r.error })
        .eq("id", x.id);
    }
    return responder({ tomados: lista?.length ?? 0, enviados });
  } catch (e) {
    console.error("seguimiento", e instanceof Error ? e.message : (e as { code?: string })?.code ?? "error");
    return responder({ error: "No se pudo completar" }, 500);
  }
});
