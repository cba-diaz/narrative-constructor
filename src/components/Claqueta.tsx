import { useRef } from "react";
import { useInclinacion } from "@/hooks/useEscena3d";
import { cn } from "@/lib/utils";
import { TONOS, acto } from "@/data/guion";

interface Props {
  startup: string;
  bloque: number;
  escena: string;
  toma?: number;
  cerrada?: boolean;
  /** Se inclina con el mouse o el desplazamiento */
  viva?: boolean;
  className?: string;
}

/** La claqueta del sitio. Está dibujada en em: el tamaño lo da el font-size del contenedor */
export function Claqueta({ startup, bloque, escena, toma = 1, cerrada, viva = false, className }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  useInclinacion(ref, viva);
  const nombre = startup.trim() || "Tu startup";
  const talla = (t: string, max: number, caben: number) => ({ fontSize: `${t.length > caben ? (max * caben) / t.length : max}em` });
  return (
    <div ref={ref} className={cn("claq", cerrada && "cerrada", className)} aria-hidden="true">
      <div className="claq-palo alto" />
      <div className="claq-palo bajo" />
      <div className="claq-tabla">
        <div>
          <span>Startup</span>
          <b className="claq-nombre" style={talla(nombre, 5.4, 13)}>
            {nombre}
          </b>
        </div>
        <div className="claq-tres">
          <div>
            <span>Bloque</span>
            <b>{bloque}</b>
          </div>
          <div>
            <span>Toma</span>
            <b>{toma}</b>
          </div>
          <div>
            <span>Acto</span>
            <b>{TONOS[acto(bloque)]}</b>
          </div>
        </div>
        <div>
          <span>Escena</span>
          <b style={talla(escena, 5, 14)}>{escena}</b>
        </div>
      </div>
    </div>
  );
}
