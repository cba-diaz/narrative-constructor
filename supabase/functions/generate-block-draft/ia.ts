// Prompt y proveedores de IA. Sin dependencias, para poder probarlo fuera del servidor.
export type Mensaje = { role: "system" | "user"; content: string };
export type Bloque = {
  nombre: string;
  palabrasMin: number;
  palabrasMax: number;
  estructura: { titulo: string; descripcion: string }[];
  restricciones: string[];
  prohibido: string[];
  ejemplo: string;
};
type Env = (nombre: string) => string | undefined;

export const LIMITE_DIARIO = 20;
/** Un bloque real pesa menos de 10.000 caracteres; más que esto no es un pitch. */
export const MAX_CARACTERES = 24000;
export const MODELO_CLOUDFLARE = "@cf/google/gemma-4-26b-a4b-it";
const MODELO_LOVABLE = "google/gemini-3-flash-preview";
const ESPERA_MS = 25000;
/** Cloudflare suele responder en 2 a 8 segundos, pero a veces se queda colgado: se corta antes y se reintenta. */
const ESPERA_CLOUDFLARE_MS = 12000;

export function armarMensajes(
  sectionNumber: number,
  exercisesData: Record<string, Record<string, string>>,
  block: Bloque,
  protagonistData?: Record<string, string>,
): Mensaje[] {
  // Build context from exercises
  const exercisesSummary = Object.entries(exercisesData as Record<string, Record<string, string>>)
    .map(([exerciseId, fields]) => {
      let filteredFields = Object.entries(fields)
        .filter(([_, v]) => v && v.trim().length > 0);

      // If section 8, check if founder 3 is empty and exclude those fields
      if (sectionNumber === 8) {
        const f3Name = fields["fundador_3_nombre"]?.trim();
        const f3Exp = fields["fundador_3_experiencia"]?.trim();
        if (!f3Name && !f3Exp) {
          filteredFields = filteredFields.filter(([k]) => !k.startsWith("fundador_3"));
        }
      }

      const filledFields = filteredFields
        .map(([k, v]) => `  - ${k}: ${v}`)
        .join("\n");
      return filledFields ? `Ejercicio ${exerciseId}:\n${filledFields}` : null;
    })
    .filter(Boolean)
    .join("\n\n");

  let protagonistSummary = "";
  if (protagonistData) {
    const p = protagonistData as Record<string, string>;
    protagonistSummary = Object.entries(p)
      .filter(([_, v]) => v && v.trim().length > 0)
      .map(([k, v]) => `  - ${k}: ${v}`)
      .join("\n");
    if (protagonistSummary) {
      protagonistSummary = `\nProtagonista:\n${protagonistSummary}`;
    }
  }

  const systemPrompt = `Eres un coach de pitch de inversión experto. Tu trabajo es redactar el borrador de UN bloque del pitch basándote en los datos que el usuario preparó en ejercicios previos.

REGLAS ABSOLUTAS (INCUMPLIR CUALQUIERA = RESPUESTA RECHAZADA):
1. LÍMITE DE PALABRAS ESTRICTO: El texto DEBE tener ENTRE ${block.palabrasMin} Y ${block.palabrasMax} PALABRAS. CUENTA CADA PALABRA ANTES DE RESPONDER. Si tu borrador tiene más de ${block.palabrasMax} palabras, RECÓRTALO. Si tiene menos de ${block.palabrasMin}, AMPLÍALO. VERIFICA EL CONTEO FINAL.
2. DEBE cumplir TODAS estas restricciones: ${JSON.stringify(block.restricciones)}
3. PROHIBIDO usar cualquiera de estos elementos: ${JSON.stringify(block.prohibido)}
4. Sigue esta estructura:
${block.estructura.map((s: { titulo: string; descripcion: string }) => `   - ${s.titulo}: ${s.descripcion}`).join("\n")}

5. Usa español latinoamericano natural, directo, sin florituras.
6. NO inventes datos. Solo usa la información proporcionada por el usuario. Toda cifra, porcentaje, fecha, lugar, nombre o fuente que escribas debe estar en sus datos. Si una restricción o la estructura pide un dato que el usuario no entregó, OMÍTELO: esta regla está por encima de las demás, incluido el mínimo de palabras. Tampoco compares con el mercado, la industria, la competencia o un promedio, ni digas a cuántas personas les pasa, si el usuario no lo escribió.
7. NO agregues encabezados, títulos ni etiquetas de sección. Solo el texto narrativo corrido.
8. Responde ÚNICAMENTE con el texto del bloque. Sin explicaciones, sin comentarios, sin meta-texto, sin conteo de palabras.
9. PRIORIDAD MÁXIMA: Mantener el texto entre ${block.palabrasMin}-${block.palabrasMax} palabras. Sé conciso. Elimina redundancias. Cada palabra debe aportar valor.

EJEMPLO DE REFERENCIA (para que entiendas el tono y estilo, NO lo copies):
${block.ejemplo}`;

  const userPrompt = `Redacta el bloque "${block.nombre}" (${block.palabrasMin}-${block.palabrasMax} palabras) usando estos datos:

${exercisesSummary}
${protagonistSummary}

Recuerda: entre ${block.palabrasMin} y ${block.palabrasMax} palabras exactas. Solo texto narrativo.`;

  return [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];
}

/** Quita razonamientos, comillas envolventes y títulos que algunos modelos agregan. */
export function limpiar(texto: unknown): string {
  if (typeof texto !== "string") return "";
  let t = texto.replace(/<think>[\s\S]*?<\/think>/gi, "");
  if (/<think>/i.test(t)) return "";
  t = t.replace(/^\s*#{1,6}\s.*\n+/, "").replace(/\*\*/g, "").trim();
  if (/^"[^"]*"$/.test(t)) t = t.slice(1, -1).trim();
  return t;
}

export function proveedores(env: Env) {
  const lista: { nombre: string; url: string; clave: string; modelo: string }[] = [];
  const cuenta = env("CLOUDFLARE_ACCOUNT_ID")?.trim();
  const token = env("CLOUDFLARE_AI_TOKEN")?.trim();
  if (cuenta && token) {
    lista.push({
      nombre: "cloudflare",
      url: `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(cuenta)}/ai/v1/chat/completions`,
      clave: token,
      modelo: env("CLOUDFLARE_AI_MODEL")?.trim() || MODELO_CLOUDFLARE,
    });
  }
  const lovable = env("LOVABLE_API_KEY");
  if (lovable) {
    lista.push({
      nombre: "lovable",
      url: "https://ai.gateway.lovable.dev/v1/chat/completions",
      clave: lovable,
      modelo: MODELO_LOVABLE,
    });
  }
  return lista;
}

/** Sin esto, estos modelos razonan antes de escribir y superan la espera. */
export function opcionesModelo(modelo: string): Record<string, unknown> {
  if (modelo.includes("/gemma-4")) return { chat_template_kwargs: { enable_thinking: false } };
  if (modelo.includes("/gpt-oss")) return { reasoning_effort: "low" };
  return {};
}

/** Prueba cada proveedor en orden y devuelve el primer texto útil. Null si ninguno respondió. */
export async function pedirTexto(mensajes: Mensaje[], env: Env, pedir: typeof fetch = fetch): Promise<string | null> {
  const intentos = proveedores(env).flatMap((p) => (p.nombre === "cloudflare" ? [p, p] : [p]));
  let descartado = "";
  for (const p of intentos) {
    if (p.nombre === descartado) continue;
    try {
      const r = await pedir(p.url, {
        method: "POST",
        headers: { Authorization: `Bearer ${p.clave}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: p.modelo, messages: mensajes, max_tokens: 1500, temperature: 0.4, ...opcionesModelo(p.modelo) }),
        signal: AbortSignal.timeout(p.nombre === "cloudflare" ? ESPERA_CLOUDFLARE_MS : ESPERA_MS),
      });
      if (!r.ok) {
        // Solo el código: la respuesta podría repetir lo que escribió la persona
        console.error("IA", p.nombre, r.status);
        // Cuota agotada o clave inválida: repetir no sirve
        if (r.status < 500) descartado = p.nombre;
        continue;
      }
      const texto = limpiar((await r.json())?.choices?.[0]?.message?.content);
      if (texto) return texto;
      console.error("IA", p.nombre, "respuesta vacía");
    } catch (e) {
      console.error("IA", p.nombre, e instanceof Error ? e.name : "error");
    }
  }
  return null;
}
