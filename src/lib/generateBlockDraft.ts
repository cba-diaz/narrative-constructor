import { supabase } from '@/integrations/supabase/client';
import { ExerciseData } from '@/hooks/usePitchStore';
import { Block } from '@/data/blocks';

/** La persona ya usó sus versiones de hoy. */
export class LimiteDiario extends Error {}

/** Pide a la IA otra versión de un bloque a partir de las respuestas. */
export async function generateBlockDraft(
  sectionNumber: number,
  exercisesData: Record<string, ExerciseData>,
  block: Block,
  protagonistData?: {
    nombre: string;
    edad: string;
    profesion: string;
    ciudad: string;
    contexto?: string;
    aspiracion?: string;
    frustracion?: string;
  },
): Promise<string> {
  // Check if there's enough exercise data to generate a draft
  const hasData = Object.values(exercisesData).some(
    data => Object.values(data).some(v => v && v.trim().length > 0)
  );
  if (!hasData) return '';

  const { data, error } = await supabase.functions.invoke('generate-block-draft', {
    body: {
      sectionNumber,
      exercisesData,
      protagonistData,
      block: {
        nombre: block.nombre,
        palabrasMin: block.palabrasMin,
        palabrasMax: block.palabrasMax,
        estructura: block.estructura,
        restricciones: block.restricciones,
        prohibido: block.prohibido,
        ejemplo: block.ejemplo,
      },
    },
  });
  if (error) {
    if ((error.context as Response | undefined)?.status === 429) throw new LimiteDiario();
    throw error;
  }
  return data?.draft || '';
}
