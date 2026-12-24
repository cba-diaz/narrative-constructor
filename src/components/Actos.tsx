import { useState } from "react";
import { blocks } from "@/data/blocks";
import { TONOS, titulo } from "@/data/guion";
import { resumen } from "@/lib/resumen";
import { cn } from "@/lib/utils";

/** Los nueve bloques como fichas: al tocarlas se dan vuelta y muestran un ejemplo del libro */
export function Actos() {
  const [vuelta, setVuelta] = useState<number | null>(null);
  return (
    <div className="actos-in">
      {[1, 2, 3].map((a) => (
        <div key={a}>
          <h3>
            Acto {a}, {TONOS[a].toLowerCase()}
          </h3>
          <ol start={a * 3 - 2}>
            {blocks.slice(a * 3 - 3, a * 3).map((b) => {
              const girada = vuelta === b.numero;
              return (
                <li key={b.numero}>
                  <button className={cn("ficha", girada && "girada")} aria-expanded={girada} onClick={() => setVuelta(girada ? null : b.numero)}>
                    <span className="ficha-cara" aria-hidden={girada}>
                      <b>{titulo(b.nombre)}</b>
                      <span>{b.pregunta}</span>
                      <u>Ver un ejemplo</u>
                    </span>
                    <span className="ficha-cara reverso" aria-hidden={!girada}>
                      {resumen(b.ejemplo, 24)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}
