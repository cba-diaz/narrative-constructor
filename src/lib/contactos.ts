import { contexto, textoBloque } from "@/data/guion";
import type { Contexto } from "@/data/guion";

export interface FilaPerfil { user_id: string; full_name: string | null; email: string | null; created_at: string }
export interface FilaPitch { user_id: string; user_name: string | null; startup_name: string | null; blocks: unknown; sections: unknown; pitch_kit: unknown; updated_at: string }
export interface FilaPermiso { user_id: string; marketing_opt_in: boolean; accepted_at: string; revoked_at: string | null }

export interface Contacto {
  id: string;
  nombre: string;
  correo: string;
  startup: string;
  registro: string;
  ultima: string;
  bloques: number;
  /** Fecha en que autorizó el contacto por correo; vacía si no lo ha hecho o lo retiró */
  permiso: string;
}

function bloquesEscritos(p: FilaPitch): number {
  const kit = (p.pitch_kit ?? {}) as Record<number, { content?: string } | undefined>;
  const bl = (p.blocks ?? {}) as Record<number, string | undefined>;
  const c: Contexto = contexto(p.startup_name ?? "", (p.sections ?? {}) as Parameters<typeof contexto>[1]);
  let n = 0;
  // Igual que el tablero de la persona: cuenta lo que terminó, no lo que se arma a medias
  for (let i = 1; i <= 9; i++) {
    const escrito = kit[i]?.content?.trim() ? kit[i]!.content! : bl[i] || "";
    if (escrito.trim() && textoBloque(i, c, escrito).trim()) n++;
  }
  return n;
}

export function armarContactos(perfiles: FilaPerfil[], pitches: FilaPitch[], permisos: FilaPermiso[]): Contacto[] {
  const pitch = new Map(pitches.map((p) => [p.user_id, p]));
  const permiso = new Map<string, FilaPermiso>();
  for (const x of permisos) {
    const y = permiso.get(x.user_id);
    if (!y || x.accepted_at > y.accepted_at) permiso.set(x.user_id, x);
  }
  return perfiles
    .map((p) => {
      const t = pitch.get(p.user_id);
      const a = permiso.get(p.user_id);
      return {
        id: p.user_id,
        nombre: (p.full_name || t?.user_name || "").trim(),
        correo: (p.email || "").trim(),
        startup: (t?.startup_name || "").trim(),
        registro: p.created_at,
        ultima: t?.updated_at ?? "",
        bloques: t ? bloquesEscritos(t) : 0,
        permiso: a && !a.revoked_at && a.marketing_opt_in ? a.accepted_at : "",
      };
    })
    .sort((a, b) => b.registro.localeCompare(a.registro));
}

export const FILTROS = {
  todos: { etiqueta: "Todos", pasa: () => true },
  permiso: { etiqueta: "Puedo contactar", pasa: (c: Contacto) => !!c.permiso },
  terminados: { etiqueta: "Terminaron su pitch", pasa: (c: Contacto) => c.bloques === 9 },
  medias: { etiqueta: "Lo dejaron a medias", pasa: (c: Contacto) => c.bloques < 9 },
} as const;
export type Filtro = keyof typeof FILTROS;

const dia = (iso: string) => (iso ? new Date(iso).toLocaleDateString("sv-SE", { timeZone: "America/Santiago" }) : "");

/** Una celda que empieza con =, +, - o @ se ejecutaría como fórmula en Excel */
const celda = (v: string | number) => {
  const t = String(v).replace(/[\r\n]+/g, " ");
  return `"${(/^[\s]*[=+\-@\t]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`;
};

/** Con punto y coma y marca UTF-8, para que Excel en español separe columnas y muestre tildes */
export function aCsv(lista: Contacto[]): string {
  const filas = lista.map((c) => [c.nombre, c.correo, c.startup, dia(c.registro), dia(c.ultima), c.bloques, c.permiso ? "Sí" : "No", dia(c.permiso)]);
  return "\uFEFF" + [["Nombre", "Correo", "Startup", "Registro", "Última actividad", "Bloques de 9", "Autorizó contacto", "Fecha de autorización"], ...filas].map((f) => f.map(celda).join(";")).join("\r\n");
}
