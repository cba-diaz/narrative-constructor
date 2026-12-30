import { supabase } from '@/integrations/supabase/client';
import { ExerciseData } from '@/hooks/usePitchStore';
import { Block } from '@/data/blocks';
import { palabras } from '@/data/guion';
import { revisar } from '@/lib/fidelidad';

/** La persona ya usó sus versiones de hoy. */
export class LimiteDiario extends Error {}
/** La IA cambió cifras o fechas dos veces seguidas. */
export class DatosCambiados extends Error {}

export interface Version {
  texto: string;
  dudas: string[];
}

/**
 * Lo que se le envía a la IA. Va el guión de la persona y no el ejemplo del libro: con el ejemplo
 * a la vista, la IA copiaba sus cifras. El largo sale del guión, para que no rellene.
 */
export function pedido(numero: number, respuestas: Record<string, ExerciseData>, block: Block, guion: string, startup: string, correccion = '') {
  const n = palabras(guion);
  const max = Math.max(n + 10, Math.min(Math.round(n * 1.25), block.palabrasMax));
  return {
    sectionNumber: numero,
    exercisesData: { ...respuestas, guion_actual: { startup, texto: guion } },
    block: {
      nombre: block.nombre,
      palabrasMin: Math.max(5, Math.round(n * 0.7)),
      palabrasMax: max,
      estructura: [{ titulo: 'Orden', descripcion: 'El mismo de guion_actual, que es el texto que escribió la persona. Mejora cómo suena, no lo que dice.' }],
      restricciones: [
        'Conserva cada cifra, fecha, lugar y nombre tal como la persona los escribió. No completes una fecha ni redondees.',
        'Conserva el tiempo verbal: lo que está en futuro todavía no ocurre y debe seguir en futuro.',
        ...(guion.includes(startup) ? [`Menciona a la startup por su nombre: ${startup}.`] : []),
        'Si faltan datos, escribe un texto más corto. No rellenes.',
        ...(correccion ? [correccion] : []),
      ],
      prohibido: block.prohibido,
      ejemplo: '(sin ejemplo)',
    },
  };
}

async function pedir(body: unknown): Promise<string> {
  const { data, error } = await supabase.functions.invoke('generate-block-draft', { body });
  if (error) {
    if ((error.context as Response | undefined)?.status === 429) throw new LimiteDiario();
    throw error;
  }
  return (data?.draft || '').trim();
}

/** Pide a la IA otra versión de un bloque y revisa que no cambie los hechos. Si los cambia, pide una más. */
export async function generateBlockDraft(
  numero: number,
  respuestas: Record<string, ExerciseData>,
  block: Block,
  guion: string,
  startup: string,
  llamar: (body: unknown) => Promise<string> = pedir,
): Promise<Version> {
  const datos = Object.values(respuestas).flatMap((r) => Object.values(r)).join('\n');
  const primera = await llamar(pedido(numero, respuestas, block, guion, startup));
  if (!primera) throw new Error('vacío');
  const r1 = revisar(primera, guion, datos, startup);
  if (!r1.inventados.length && !r1.dudas.length) return { texto: primera, dudas: [] };

  const problema = [r1.inventados.length ? `La persona no escribió: ${r1.inventados.join(', ')}.` : '', ...r1.dudas].filter(Boolean).join(' ');
  let segunda = '';
  try {
    segunda = await llamar(pedido(numero, respuestas, block, guion, startup, `Tu versión anterior falló y debes corregirla. ${problema}`));
  } catch (e) {
    // Sin una segunda versión, la primera sirve solo si no inventó datos
    if (r1.inventados.length) throw e;
  }
  const r2 = segunda ? revisar(segunda, guion, datos, startup) : null;
  if (r2 && !r2.inventados.length && (r1.inventados.length || r2.dudas.length <= r1.dudas.length)) return { texto: segunda, dudas: r2.dudas };
  if (!r1.inventados.length) return { texto: primera, dudas: r1.dudas };
  throw new DatosCambiados();
}
