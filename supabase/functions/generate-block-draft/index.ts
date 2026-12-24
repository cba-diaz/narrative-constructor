import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { LIMITE_DIARIO, MAX_CARACTERES, armarMensajes, pedirTexto } from "./ia.ts";

const ALLOWED_ORIGINS = [
  "https://startupsdepelicula.com",
  "https://www.startupsdepelicula.com",
  "https://narrative-constructor.lovable.app",
];

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("origin") || "";
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  };
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const responder = (cuerpo: unknown, status = 200) =>
    new Response(JSON.stringify(cuerpo), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  try {
    // Auth check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return responder({ error: "Unauthorized" }, 401);
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    // Use getUser instead of getClaims for reliability
    const { data: userData, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !userData?.user) {
      return responder({ error: "Unauthorized" }, 401);
    }

    const crudo = await req.text();
    if (crudo.length > MAX_CARACTERES) return responder({ error: "Texto demasiado largo" }, 413);
    const { sectionNumber, exercisesData, protagonistData, block } = JSON.parse(crudo);
    if (!block?.estructura || !exercisesData) return responder({ error: "Faltan datos" }, 400);
    const mensajes = armarMensajes(sectionNumber, exercisesData, block, protagonistData);

    // El tope se descuenta antes de llamar a la IA, para que dos pedidos a la vez no lo salten
    const admin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );
    const persona = userData.user.id;
    const { data: permitido, error: errorTope } = await admin.rpc("usar_ia", {
      p_user: persona,
      p_limite: LIMITE_DIARIO,
    });
    if (errorTope) throw new Error("No se pudo revisar el tope diario");
    if (!permitido) return responder({ error: "limite_diario" }, 429);

    const draft = await pedirTexto(mensajes, (n) => Deno.env.get(n));
    if (!draft) {
      await admin.rpc("devolver_ia", { p_user: persona });
      return responder({ error: "IA no disponible" }, 503);
    }
    return responder({ draft });
  } catch (error) {
    console.error("Error:", error instanceof Error ? error.message : "desconocido");
    return responder({ error: "No se pudo generar el texto" }, 500);
  }
});
