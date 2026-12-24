import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

// El constructor ya no usa esta función. Queda cerrada para que nadie gaste IA por aquí.
serve(() => new Response(JSON.stringify({ error: "Esta función ya no está disponible" }), {
  status: 410,
  headers: { "Content-Type": "application/json" },
}));
