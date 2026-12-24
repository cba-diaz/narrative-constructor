import { useEffect, useState } from "react";
import { blocks } from "@/data/blocks";
import { titulo } from "@/data/guion";
import { sinMovimiento } from "@/hooks/useEscena3d";

const VISTA = "sdp_entrega";
const DURA = 3000;

/** Las nueve hojas caen, se ordenan en un guión y la tapa se abre. Una vez por visita y se puede saltar. */
export function Entrega({ startup, persona }: { startup: string; persona: string }) {
  const [activa, setActiva] = useState(() => {
    try {
      return !sinMovimiento() && sessionStorage.getItem(VISTA) !== startup;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!activa) return;
    const fin = () => {
      try {
        sessionStorage.setItem(VISTA, startup);
      } catch {
        // sin almacenamiento, se verá de nuevo la próxima vez
      }
      setActiva(false);
    };
    const t = window.setTimeout(fin, DURA);
    window.addEventListener("pointerdown", fin);
    window.addEventListener("keydown", fin);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("pointerdown", fin);
      window.removeEventListener("keydown", fin);
    };
  }, [activa, startup]);

  if (!activa) return null;
  return (
    <div className="entrega" aria-hidden="true">
      {blocks.map((b, i) => (
        <div key={b.numero} className="entrega-hoja" style={{ "--i": i, "--lado": i % 2 ? 1 : -1 } as React.CSSProperties}>
          {b.numero}. {titulo(b.nombre)}
        </div>
      ))}
      <div className="entrega-tapa">
        <b>{startup}</b>
        <span>Un pitch de {persona}</span>
      </div>
    </div>
  );
}
