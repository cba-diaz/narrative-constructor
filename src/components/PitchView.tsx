import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { ComprarLibro } from "@/components/IsbnGate";
import { blocks } from "@/data/blocks";
import { TONOS, acto, palabras, titulo } from "@/data/guion";
import { useTitulo } from "@/hooks/useTitulo";
import { cn } from "@/lib/utils";

interface PitchViewProps {
  userName: string;
  startupName: string;
  textos: Record<number, string>;
  /** Ya escribió el ISBN del libro: puede imprimir */
  lector: boolean;
  onPedirLibro: () => void;
  onBack: () => void;
  onEditar: (n: number) => void;
}

const POR_MINUTO = 140;

function resumen(texto: string, max = 26) {
  const t = texto.replace(/\s+/g, " ").trim();
  const frases = t.match(/.+?[.!?](?=\s|$)/g) ?? [t];
  let primera = frases[0];
  for (const f of frases.slice(1)) {
    if (palabras(primera + f) > 20) break;
    primera += f;
  }
  const p = primera.split(" ");
  return p.length <= max ? primera : `${p.slice(0, max).join(" ")}...`;
}

export function PitchView({ userName, startupName, textos, lector, onPedirLibro, onBack, onEditar }: PitchViewProps) {
  const [vista, setVista] = useState<"guion" | "storyboard">("guion");
  const [copia, setCopia] = useState<"" | "si" | "no">("");
  const escritos = blocks.filter((b) => textos[b.numero]?.trim());
  const faltan = 9 - escritos.length;
  const total = escritos.reduce((t, b) => t + palabras(textos[b.numero]), 0);
  const segundos = Math.round((total / POR_MINUTO) * 60);
  const minutos = Math.round(segundos / 30) / 2;
  const duracion = segundos < 60 ? "menos de un minuto" : minutos === 1 ? "cerca de 1 minuto" : `cerca de ${String(minutos).replace(".", ",")} minutos`;
  useTitulo("Mi pitch");

  const plano = () => [startupName, ...escritos.map((b) => textos[b.numero].trim()), "Escrito con Pitch de Película, pitchdepelicula.com"].join("\n\n");

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(plano());
      setCopia("si");
    } catch {
      setCopia("no");
    }
    window.setTimeout(() => setCopia(""), 3000);
  };

  const descargar = () => {
    const url = URL.createObjectURL(new Blob([plano()], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${startupName.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-")}-pitch.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="noche final">
      <div className="ancho final-in">
        <div className="final-txt">
          <button className="btn liso volver" onClick={onBack}>
            <ArrowLeft size={18} />
            Volver a mis bloques
          </button>
          <h1>{faltan ? "Así va tu guión" : "Tu guión está listo para ensayar"}</h1>
          <p>
            {total ? `Dura ${duracion} en voz alta. ` : ""}
            {faltan ? `${faltan === 1 ? "Falta 1 bloque" : `Faltan ${faltan} bloques`}.` : "Léelo tres veces y cambia lo que no suene a ti."}
          </p>
          <div className="fila">
            <button className="btn" onClick={copiar} disabled={!total}>
              {copia === "si" ? "Copiado" : "Copiar mi pitch"}
            </button>
            <button
              className="btn sin"
              disabled={!total}
              onClick={() => {
                if (!lector) return onPedirLibro();
                setVista("guion");
                window.setTimeout(() => window.print(), 60);
              }}
            >
              {lector ? "Imprimir o guardar en PDF" : "Imprimir con mi libro"}
            </button>
          </div>
          <p className="aviso" aria-live="polite">
            {copia === "no" && "El navegador no dejó copiar. Usa la descarga de texto."}
          </p>
          <div className="final-mas">
            <button className="enlace" onClick={descargar} disabled={!total}>
              Descargar como texto
            </button>
            <button className="enlace" onClick={() => setVista(vista === "guion" ? "storyboard" : "guion")}>
              {vista === "guion" ? "Ver como storyboard" : "Ver como guión"}
            </button>
          </div>
          {!lector && (
            <div className="final-libro">
              <h2>Ahora falta contarlo</h2>
              <p>Pitch de Película explica cada uno de estos bloques con ejemplos de cine, para que tu historia se recuerde.</p>
              <ComprarLibro />
            </div>
          )}
        </div>

        {vista === "guion" ? (
          <article className="hoja guion">
            <header>
              <h2>{startupName}</h2>
              <p>Un pitch de {userName}</p>
            </header>
            {blocks.map((b) => {
              const t = textos[b.numero]?.trim();
              return (
                <section key={b.numero} className={cn(!t && "falta")}>
                  {b.numero % 3 === 1 && (
                    <p className="guion-acto">
                      Acto {acto(b.numero)}, {TONOS[acto(b.numero)].toLowerCase()}
                    </p>
                  )}
                  <h3>
                    <span>
                      {b.numero}. {titulo(b.nombre)}
                    </span>
                    <button className="enlace" onClick={() => onEditar(b.numero)} aria-label={`${t ? "Editar" : "Escribir"} ${titulo(b.nombre)}`}>
                      {t ? "Editar" : "Escribir"}
                    </button>
                  </h3>
                  {t && <p className="guion-texto">{t}</p>}
                </section>
              );
            })}
            <footer>Escrito con Pitch de Película, pitchdepelicula.com</footer>
          </article>
        ) : (
          <div className="cuadros">
            {blocks.map((b) => (
              <button key={b.numero} className="cuadro" onClick={() => onEditar(b.numero)}>
                <b>
                  {b.numero}. {titulo(b.nombre)}
                </b>
                <span>{textos[b.numero]?.trim() ? resumen(textos[b.numero]) : "Este cuadro espera su escena."}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
