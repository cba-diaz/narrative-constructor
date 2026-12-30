import type { CSSProperties } from "react";
import { blocks } from "@/data/blocks";
import { TONOS, acto, titulo } from "@/data/guion";

interface HojaImpresaProps {
  startup: string;
  persona: string;
  apertura: string;
  textos: Record<number, string>;
}

// Va aquí y no en index.css para que solo cambie los márgenes cuando esta hoja existe.
// Las cajas vacías de arriba evitan que el navegador ponga la fecha y el título.
const PAGINA = `@page {
  size: A4;
  margin: 22mm 0 26mm;
  @top-left { content: ""; }
  @top-center { content: ""; }
  @top-right { content: ""; }
  @bottom-left { content: "HiPitch"; font: 700 14pt "Barlow Condensed", sans-serif; color: #14161f; vertical-align: top; padding: 6mm 0 0 24mm; }
  @bottom-center { content: ""; }
  @bottom-right { content: counter(page); font: 500 10pt "Instrument Sans", sans-serif; color: #5f5a51; vertical-align: top; padding: 6mm 24mm 0 0; }
}
@page :first { margin-top: 0; }`;

const RAYAS = Array.from({ length: 11 }, (_, k) => `M${k * 20 + 2} 0h10l-8 8h-10z`).join("");

/** El nombre va lo más grande que quepa: manda la palabra más larga */
export function cuerpoNombre(nombre: string) {
  const larga = Math.max(1, ...nombre.split(/\s+/).map((p) => p.length));
  const tope = nombre.length > 30 ? 48 : nombre.length > 16 ? 62 : 88;
  return Math.max(20, Math.min(tope, Math.floor(450 / (larga * 0.44))));
}

/** Abre la impresión cuando ya están las letras y el logo; el PDF queda con el nombre de la startup */
export async function imprimirHoja(startup: string) {
  const listo = Promise.allSettled([
    document.fonts?.load('700 20px "Barlow Condensed"'),
    document.fonts?.load('600 20px "Barlow Condensed"'),
    document.fonts?.load('400 16px "Instrument Sans"'),
    document.fonts?.load('500 16px "Instrument Sans"'),
    document.querySelector<HTMLImageElement>(".impresa-logo")?.decode(),
  ]);
  await Promise.race([listo, new Promise((r) => window.setTimeout(r, 2500))]);
  const antes = document.title;
  document.title = `${startup}, pitch`;
  window.addEventListener("afterprint", () => (document.title = antes), { once: true });
  window.print();
}

/** El entregable final, con la marca de HiPitch. En pantalla no se ve: solo existe al imprimir o guardar en PDF */
export function HojaImpresa({ startup, persona, apertura, textos }: HojaImpresaProps) {
  const escritos = blocks.filter((b) => textos[b.numero]?.trim());
  return (
    <article className="impresa" aria-hidden="true">
      <style media="print">{PAGINA}</style>
      <header>
        <img className="impresa-logo" src="/hipitch-blanco.png" alt="" />
        <h1 style={{ "--cuerpo": `${cuerpoNombre(startup)}pt` } as CSSProperties}>{startup}</h1>
        <p>Un pitch de {persona}</p>
      </header>
      <svg viewBox="0 0 210 8">
        <path fill="#14161f" d="M0 0h210v8H0z" />
        <path fill="#f5f1e4" d={RAYAS} />
      </svg>
      <div className="impresa-cuerpo">
        {apertura && <p className="impresa-apertura">{apertura}</p>}
        {escritos.map((b, i) => (
          <section key={b.numero}>
            {(i === 0 || acto(escritos[i - 1].numero) !== acto(b.numero)) && (
              <p className="impresa-acto">
                Acto {acto(b.numero)}, {TONOS[acto(b.numero)].toLowerCase()}
              </p>
            )}
            <h2>
              <span>{b.numero}</span>
              {titulo(b.nombre)}
            </h2>
            {textos[b.numero]
              .trim()
              .split(/\n+/)
              .map((p, j) => (
                <p key={j} className="impresa-texto">
                  {p}
                </p>
              ))}
          </section>
        ))}
        <footer>Preparado con HiPitch, entrenamiento de pitch. hipitch.pro</footer>
      </div>
    </article>
  );
}
