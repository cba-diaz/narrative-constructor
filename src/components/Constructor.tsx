import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { blocks } from "@/data/blocks";
import { Claqueta } from "@/components/Claqueta";
import {
  CIERRES,
  Campo,
  Contexto,
  Pregunta,
  armarBloque,
  textoBloque,
  contexto,
  crecimiento,
  extrasDe,
  palabras,
  pendientes,
  relacion,
  respondida,
  respuestasVisibles,
  titulo,
  visibles,
} from "@/data/guion";
import { sinMovimiento } from "@/hooks/useEscena3d";
import { usePitchStore } from "@/hooks/usePitchStore";
import { useTitulo } from "@/hooks/useTitulo";
import { DatosCambiados, LimiteDiario, Version, generateBlockDraft } from "@/lib/generateBlockDraft";
import { cn } from "@/lib/utils";

interface Props {
  numero: number;
  /** "1".."n" para las preguntas, "escena" para el texto final, "x0-2" para las opcionales */
  paso: string | null;
  irPaso: (paso: string, reemplazar?: boolean) => void;
  onVolver: () => void;
  onSiguiente: () => void;
}

export function Constructor({ numero, paso, irPaso, onVolver, onSiguiente }: Props) {
  const { data, saveStatus, setExerciseData, setBlockContent, saveToPitchKit } = usePitchStore();
  const c = useMemo(() => contexto(data.startupName, data.sections, data.userName), [data.startupName, data.sections, data.userName]);
  const extras = extrasDe(numero, c);
  const block = blocks[numero - 1];
  const nombre = titulo(block.nombre);
  const qs = visibles(numero, c);
  const escrito = data.pitchKit[numero]?.content?.trim() ? data.pitchKit[numero].content : data.blocks[numero] || "";
  const [corte, setCorte] = useState("");
  const tituloRef = useRef<HTMLHeadingElement>(null);
  useTitulo(nombre);

  // Sin paso en la dirección: seguir en la primera pregunta sin responder
  useEffect(() => {
    if (paso) return;
    const i = qs.findIndex((q) => !respondida(q, c));
    irPaso(i < 0 || escrito.trim() ? "escena" : String(i + 1), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paso]);

  const extra = paso?.match(/^x(\d+)-(\d+)$/);
  const grupo = extra ? extras[Number(extra[1])] : undefined;
  const enEscena = paso === "escena" || (!!extra && !grupo);
  const total = grupo ? grupo.preguntas.length : qs.length;
  const i = grupo ? Math.min(Number(extra![2]), total - 1) : Math.min(Math.max(Number(paso) || 1, 1), total) - 1;
  const q = enEscena ? null : grupo ? grupo.preguntas[i] : qs[i];

  useEffect(() => {
    window.scrollTo(0, 0);
    // Con teclado físico se escribe de inmediato; en el teléfono no se abre el teclado sin pedirlo
    const campo = document.querySelector<HTMLElement>("[data-primero]");
    if (campo && window.matchMedia("(pointer: fine)").matches) campo.focus();
    else tituloRef.current?.focus({ preventScroll: true });
  }, [paso, numero]);

  const ir = (delta: number) => {
    const n = i + delta;
    if (grupo) return irPaso(n < 0 || n >= total ? "escena" : `x${extra![1]}-${n}`);
    if (n < 0) return onVolver();
    irPaso(n >= total ? "escena" : String(n + 1));
  };
  const atras = () => (enEscena ? irPaso(String(qs.length)) : ir(-1));

  const terminar = (texto: string) => {
    setBlockContent(numero, texto);
    saveToPitchKit(numero, texto);
    setCorte(texto);
    window.setTimeout(onSiguiente, sinMovimiento() ? 900 : 1900);
  };

  const guardar = (f: Campo, valor: string) => {
    const otros: Record<string, string> = { [f.id]: valor };
    const s = { ...data.sections, [numero]: { exercises: { ...data.sections[numero]?.exercises } } };
    s[numero].exercises[f.ej] = { ...s[numero].exercises[f.ej], ...otros };
    const c2 = contexto(data.startupName, s);
    if (f.ej === "4_1" && f.id.startsWith("numero_")) otros.crecimiento = crecimiento(c2);
    if (f.ej === "6_2" && (f.id === "cac" || f.id === "ltv")) otros.ratio = relacion(c2);
    setExerciseData(numero, f.ej, otros);
  };

  if (!paso) return null;

  return (
    <div className="papel pantalla">
      <header className="barra noche">
        <div className="ancho barra-in">
          <button className="barra-volver" onClick={onVolver} aria-label="Volver a mis bloques">
            <span className="mini" aria-hidden="true">
              <i />
              <i />
              <u>{numero}</u>
            </span>
            <span className="barra-txt">
              <b>{nombre}</b>
              <small>Bloque {numero} de 9</small>
            </span>
          </button>
          <span className={cn("guardado", saveStatus === "error" && "mal")} role="status">
            {saveStatus === "error" ? "Sin conexión" : saveStatus === "saving" ? "Guardando" : "Guardado"}
          </span>
        </div>
        <div
          className="progreso"
          role="progressbar"
          aria-label={grupo ? grupo.nombre : `Avance del bloque ${numero}`}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={enEscena ? total : i}
        >
          <span style={{ transform: `scaleX(${enEscena ? 1 : (i + 0.15) / total})` }} />
        </div>
      </header>

      <main className="ancho trabajo">
        {q ? (
          <>
            <form
              className="pregunta entra"
              key={`${numero}-${q.clave}`}
              onSubmit={(e) => {
                e.preventDefault();
                ir(1);
              }}
            >
              <p className="cuenta">{grupo ? `${grupo.nombre}, ${i + 1} de ${total}` : `Pregunta ${i + 1} de ${total}`}</p>
              <h1 ref={tituloRef} tabIndex={-1} id="pregunta">
                {q.titulo(c)}
              </h1>
              {q.ayuda?.(c) && <p className="ayuda">{q.ayuda(c)}</p>}
              <Campos q={q} c={c} guardar={guardar} avanzar={() => ir(1)} />
              <Aviso q={q} c={c} />
              <div className="acciones">
                <button type="button" className="btn liso" onClick={atras}>
                  <ArrowLeft size={18} />
                  Atrás
                </button>
                <button type="submit" className={cn("btn", !respondida(q, c) && "sin")}>
                  {respondida(q, c) ? "Siguiente" : "Saltar por ahora"}
                  <ArrowRight size={18} />
                </button>
              </div>
            </form>
            <Hoja numero={numero} nombre={nombre} c={c} qs={qs} actual={grupo ? null : q.clave} />
          </>
        ) : (
          <Escena
            key={numero}
            numero={numero}
            c={c}
            escrito={escrito}
            ultimoArmado={c.v(`${numero}_guion`, "texto")}
            recordarArmado={(texto) => setExerciseData(numero, `${numero}_guion`, { texto })}
            cambiar={(texto) => {
              setBlockContent(numero, texto);
              if (data.pitchKit[numero]) saveToPitchKit(numero, texto);
            }}
            pulir={() =>
              generateBlockDraft(numero, respuestasVisibles(numero, c), block, textoBloque(numero, c, escrito), data.startupName)
            }
            irPaso={irPaso}
            atras={atras}
            terminar={terminar}
            tituloRef={tituloRef}
          />
        )}
      </main>

      {corte && (
        <div className="corte noche" role="status">
          <Claqueta startup={data.startupName} bloque={numero} escena={nombre} cerrada />
          <div className="corte-hojas" aria-hidden="true">
            <div className="hoja">
              <h2>{numero < 9 ? `${numero + 1}. ${titulo(blocks[numero].nombre)}` : data.startupName}</h2>
              <p className="hueco" />
              <p className="hueco corto" />
              <p className="hueco" />
            </div>
            <div className="hoja corte-pasa">
              <h2>
                {numero}. {nombre}
              </h2>
              <p>{corte}</p>
            </div>
          </div>
          <p>{CIERRES[numero]}</p>
        </div>
      )}
    </div>
  );
}

function Aviso({ q, c }: { q: Pregunta; c: Contexto }) {
  const texto = q.aviso?.(c);
  return (
    <p className="aviso" aria-live="polite">
      {texto}
    </p>
  );
}

function Campos({
  q,
  c,
  guardar,
  avanzar,
}: {
  q: Pregunta;
  c: Contexto;
  guardar: (f: Campo, valor: string) => void;
  avanzar: () => void;
}) {
  // Lo que ya respondió en otro bloque aparece escrito
  useEffect(() => {
    q.campos.forEach((f) => {
      const d = f.defecto?.(c);
      if (d && !c.v(f.ej, f.id)) guardar(f, d);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.clave]);

  const inicio = q.inicio?.(c);
  const solo = q.campos.length === 1;

  if (solo && q.campos[0].opciones) {
    const f = q.campos[0];
    const actual = c.v(f.ej, f.id);
    return (
      <div className="opciones" role="radiogroup" aria-labelledby="pregunta">
        {f.opciones!.map((o, k) => (
          <label key={o.valor} className={cn("opcion", actual === o.valor && "elegida")}>
            <input
              type="radio"
              name={f.id}
              value={o.valor}
              checked={actual === o.valor}
              data-primero={k === 0 || undefined}
              onChange={() => guardar(f, o.valor)}
            />
            <span>{o.texto}</span>
            {actual === o.valor && <Check size={18} aria-hidden="true" />}
          </label>
        ))}
      </div>
    );
  }

  return (
    <>
      <div className={cn("campos", q.filas && "filas", !solo && !q.filas && q.campos.length === 2 && "dos")}>
        {q.campos.map((f, k) => {
          const valor = c.v(f.ej, f.id);
          const comun = {
            id: f.id,
            value: valor,
            "data-primero": k === 0 || undefined,
            autoComplete: "off",
            enterKeyHint: "next" as const,
            "aria-labelledby": solo ? "pregunta" : undefined,
            "aria-describedby": solo ? "ejemplo" : undefined,
            autoCapitalize: inicio ? "none" : undefined,
          };
          return (
            <div key={f.id} className={cn("campo", inicio && "con-inicio")}>
              {f.etiqueta && <label htmlFor={f.id}>{f.etiqueta}</label>}
              {inicio && (
                <label htmlFor={f.id} className="inicio">
                  {inicio}
                </label>
              )}
              {f.linea ? (
                <input
                  {...comun}
                  inputMode={f.numero ? "numeric" : undefined}
                  placeholder={solo ? undefined : f.numero ? f.ejemplo : `Ej: ${f.ejemplo}`}
                  onChange={(e) => guardar(f, e.target.value)}
                />
              ) : (
                <textarea
                  {...comun}
                  rows={3}
                  onChange={(e) => guardar(f, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                      e.preventDefault();
                      avanzar();
                    }
                  }}
                />
              )}
            </div>
          );
        })}
      </div>
      {q.maxPalabras && (
        <p className="contador">
          {palabras(c.v(q.campos[0].ej, q.campos[0].id))} de {q.maxPalabras} palabras
        </p>
      )}
      {solo && q.campos[0].ejemplo && (
        <p className="ejemplo" id="ejemplo">
          <b>Ejemplo:</b> {inicio ? "..." : ""}
          {q.campos[0].ejemplo}
        </p>
      )}
    </>
  );
}

/** El guión del bloque, que se escribe solo mientras la persona responde */
function Hoja({ numero, nombre, c, qs, actual }: { numero: number; nombre: string; c: Contexto; qs: Pregunta[]; actual: string | null }) {
  const lineas = qs.filter((q) => q.armar).map((q) => ({ clave: q.clave, texto: q.armar!(c) }));
  const vacio = lineas.every((l) => !l.texto);
  return (
    <aside className="hoja lateral" aria-label="Así va quedando tu guión">
      <h2>
        {numero}. {nombre}
      </h2>
      {vacio && <p className="nota">Aquí se va escribiendo tu guión con cada respuesta.</p>}
      {lineas.map((l) =>
        l.texto ? (
          <p key={`${l.clave}-escrita`} className={cn("entra-linea", l.clave === actual && "actual")}>
            {l.texto}
          </p>
        ) : (
          <p key={l.clave} className={cn("hueco", l.clave === actual && "actual")} aria-hidden="true" />
        ),
      )}
    </aside>
  );
}

function Escena({
  numero,
  c,
  escrito,
  ultimoArmado,
  recordarArmado,
  cambiar,
  pulir,
  irPaso,
  atras,
  terminar,
  tituloRef,
}: {
  numero: number;
  c: Contexto;
  escrito: string;
  ultimoArmado: string;
  recordarArmado: (t: string) => void;
  cambiar: (t: string) => void;
  pulir: () => Promise<Version>;
  irPaso: (p: string) => void;
  atras: () => void;
  terminar: (t: string) => void;
  tituloRef: React.RefObject<HTMLHeadingElement>;
}) {
  const block = blocks[numero - 1];
  const extras = extrasDe(numero, c);
  const faltan = pendientes(numero, c);
  const armado = armarBloque(numero, c);
  // Si nunca editó el texto, siempre se muestra el que sale de sus respuestas
  const sinEditar = !escrito.trim() || escrito === ultimoArmado;
  const texto = textoBloque(numero, c, escrito);
  const [borrado, setBorrado] = useState(false);
  const [anterior, setAnterior] = useState<string | null>(null);
  const [propuesta, setPropuesta] = useState<Version | null>(null);
  const [estado, setEstado] = useState<"" | "pidiendo" | "fallo" | "tope" | "datos">("");
  const visible = borrado ? "" : texto;
  const n = palabras(visible);
  const desactualizado = !sinEditar && !!armado && !!ultimoArmado && armado !== ultimoArmado;
  const area = useRef<HTMLTextAreaElement>(null);
  const vivo = useRef(true);
  useEffect(() => {
    vivo.current = true;
    return () => {
      vivo.current = false;
    };
  }, []);

  useEffect(() => {
    const a = area.current;
    if (!a) return;
    a.style.height = "auto";
    a.style.height = `${a.scrollHeight + 2}px`;
  }, [visible]);

  const escribir = (t: string) => {
    setBorrado(!t);
    if (sinEditar && armado) recordarArmado(armado);
    cambiar(t);
  };
  const reemplazar = (t: string, esArmado = false) => {
    setAnterior(visible);
    setBorrado(false);
    recordarArmado(armado);
    if (!esArmado || t) cambiar(t);
  };
  const pedir = async () => {
    setEstado("pidiendo");
    setPropuesta(null);
    try {
      const t = await pulir();
      if (!vivo.current) return;
      setPropuesta(t);
      setEstado("");
    } catch (e) {
      if (vivo.current) setEstado(e instanceof LimiteDiario ? "tope" : e instanceof DatosCambiados ? "datos" : "fallo");
    }
  };

  if (!texto && !borrado) {
    return (
      <div className="pregunta entra">
        <h1 ref={tituloRef} tabIndex={-1}>
          Todavía no hay nada que leer
        </h1>
        <p className="ayuda">Responde al menos una pregunta de este bloque y tu texto aparece aquí.</p>
        <button className="btn" onClick={() => irPaso("1")}>
          Ir a la primera pregunta
          <ArrowRight size={18} />
        </button>
      </div>
    );
  }

  const largo =
    n < block.palabrasMin
      ? faltan
        ? `${n} palabras. ${faltan === 1 ? "Te queda 1 pregunta que puede" : `Te quedan ${faltan} preguntas que pueden`} sumarle detalle, si quieres.`
        : `${n} palabras. Respondiste todo, y corto también funciona. Si quieres más detalle, puedes llegar hasta ${block.palabrasMax}.`
      : n > block.palabrasMax
        ? `${n} palabras. El libro sugiere hasta ${block.palabrasMax}. Si puedes, corta alguna frase.`
        : `${n} palabras. Es un buen largo.`;

  return (
    <>
      <div className="escena entra">
        <h1 ref={tituloRef} tabIndex={-1}>
          Así quedó tu escena
        </h1>
        <p className="ayuda">Léela en voz alta y cambia lo que no suene a ti.</p>
        <label htmlFor="texto" className="sr-only">
          Texto del bloque {titulo(block.nombre)}
        </label>
        <textarea id="texto" ref={area} className="hoja editable" value={visible} onChange={(e) => escribir(e.target.value)} />
        <p className="contador">{largo}</p>

        {anterior !== null && (
          <p className="franja">
            Cambiamos el texto.
            <button
              className="enlace"
              onClick={() => {
                cambiar(anterior);
                setBorrado(!anterior);
                setAnterior(null);
              }}
            >
              Deshacer
            </button>
          </p>
        )}
        {desactualizado && anterior === null && (
          <p className="franja">
            Cambiaste respuestas después de editar este texto.
            <button className="enlace" onClick={() => reemplazar(armado, true)}>
              Rehacerlo con mis respuestas
            </button>
          </p>
        )}

        {propuesta && (
          <section className="propuesta" aria-label="Versión de la IA">
            <h2>Otra versión, escrita por la IA</h2>
            <p>{propuesta.texto}</p>
            <div className="propuesta-ojo">
              <b>La IA puede cambiar lo que escribiste</b>
              {propuesta.dudas.map((d) => (
                <p key={d}>{d}</p>
              ))}
              <p>Compara nombres, cifras y fechas con tu texto antes de usarla.</p>
            </div>
            <div className="fila">
              <button
                className="btn sin"
                onClick={() => {
                  reemplazar(propuesta.texto);
                  setPropuesta(null);
                }}
              >
                Usar esta versión
              </button>
              <button className="btn liso" onClick={() => setPropuesta(null)}>
                Quedarme con la mía
              </button>
            </div>
          </section>
        )}

        <div className="acciones">
          <button type="button" className="btn liso" onClick={atras}>
            <ArrowLeft size={18} />
            Atrás
          </button>
          <button
            className="btn"
            disabled={!visible.trim()}
            onClick={() => {
              if (sinEditar && armado) recordarArmado(armado);
              terminar(visible);
            }}
          >
            {numero === 9 ? "Ver mi pitch completo" : "Listo, siguiente bloque"}
            <ArrowRight size={18} />
          </button>
        </div>
      </div>

      <aside className="mejorar" aria-label="Si quieres mejorarla">
        <h2>Si quieres mejorarla</h2>
        <p>Nada de esto es obligatorio.</p>
        <button className="tarea" onClick={pedir} disabled={estado === "pidiendo"}>
          <b>
            {estado === "pidiendo" && <Loader2 size={16} className="gira" aria-hidden="true" />}
            {estado === "pidiendo" ? "Escribiendo otra versión" : "Pedir otra versión a la IA"}
          </b>
          <span>Envía las respuestas y el texto de este bloque, con el nombre de tu startup, a un modelo de IA en Cloudflare o Google. Tu texto no cambia hasta que tú lo decidas. Hasta 20 al día.</span>
        </button>
        <p className="aviso" aria-live="polite">
          {estado === "fallo" && "La IA no respondió. Tu texto sigue igual y puedes continuar sin ella."}
          {estado === "datos" && "La IA cambió cifras o fechas tuyas, así que descartamos su versión. Tu texto sigue igual."}
          {estado === "tope" && "Ya usaste tus 20 versiones de hoy. Mañana puedes pedir más; tu texto sigue igual."}
        </p>
        {extras.map((g, k) => {
          const hechas = g.preguntas.filter((q) => respondida(q, c)).length;
          return (
            <button key={g.nombre} className="tarea" onClick={() => irPaso(`x${k}-0`)}>
              <b>{g.nombre}</b>
              <span>
                {g.para}. {hechas ? `${hechas} de ${g.preguntas.length} respondidas.` : g.preguntas.length === 1 ? "1 pregunta." : `${g.preguntas.length} preguntas.`}
              </span>
            </button>
          );
        })}
        <details>
          <summary>Qué pide el libro en este bloque</summary>
          <ul>
            {block.restricciones.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </details>
        <details>
          <summary>Leer un ejemplo terminado</summary>
          <p className="muestra">{block.ejemplo}</p>
        </details>
      </aside>
    </>
  );
}
