import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Claqueta } from "@/components/Claqueta";
import { HiPitch } from "@/components/HiPitch";
import { Pie } from "@/components/LandingPage";
import { blocks } from "@/data/blocks";
import { Contexto, TONOS, avance, respondida, titulo, visibles } from "@/data/guion";
import { useAuth } from "@/hooks/useAuth";
import { usePitchStore } from "@/hooks/usePitchStore";
import { useTitulo } from "@/hooks/useTitulo";
import { cn } from "@/lib/utils";

interface Props {
  startupName: string;
  c: Contexto;
  terminados: number[];
  onAbrir: (n: number) => void;
  onVerPitch: () => void;
  onReset: () => void;
}

export function HubPage({ startupName, c, terminados, onAbrir, onVerPitch, onReset }: Props) {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { flushSave, cambiarNombre } = usePitchStore();
  const [nuevo, setNuevo] = useState<string | null>(null);
  useTitulo("Mis bloques");

  const sigue = blocks.find((b) => !terminados.includes(b.numero));
  const { hechas, total } = avance(c);
  const nombreSigue = sigue ? titulo(sigue.nombre) : "";
  const sinResponder = total - hechas;
  const nada = !hechas && !terminados.length;
  const estado = (n: number) => {
    const qs = visibles(n, c);
    const r = qs.filter((q) => respondida(q, c)).length;
    if (terminados.includes(n)) return r < qs.length ? `Listo, ${qs.length - r} sin responder` : "Listo";
    return r ? `${r} de ${qs.length} preguntas` : `${qs.length} preguntas`;
  };

  return (
    <div className="papel">
      <div className="ancho">
        <header className="nav">
          <strong>Startups de Película</strong>
        </header>

        <section className="tablero-top">
          <div>
            <h1>{sigue ? (nada ? "Empecemos por el problema" : `Sigue con ${nombreSigue.toLowerCase()}`) : sinResponder ? "Tu pitch ya tiene sus nueve bloques" : "Tu pitch está completo"}</h1>
            <p className="bajada">
              {!sigue
                ? `${sinResponder ? `${sinResponder === 1 ? "Quedó 1 pregunta" : `Quedaron ${sinResponder} preguntas`} sin responder. Complétalas si te sirven. ` : ""}Léelo en voz alta tres veces antes de presentarlo.`
                : nada
                  ? "Son preguntas cortas y puedes saltar las que no sepas."
                  : terminados.length
                    ? `Llevas ${terminados.length} de 9 bloques y ${hechas} de ${total} preguntas.`
                    : `Llevas ${hechas} de ${total} preguntas.`}
            </p>
            <div className="fila">
              <button className="btn grande" onClick={() => (sigue ? onAbrir(sigue.numero) : onVerPitch())}>
                {!sigue ? "Ver mi pitch" : nada ? "Empezar" : "Continuar"}
                <ArrowRight size={20} />
              </button>
              {sigue && !nada && (
                <button className="btn sin" onClick={onVerPitch}>
                  Ver lo que llevo
                </button>
              )}
            </div>
            {nuevo === null ? (
              <p className="renombrar">
                Tu startup se llama <b>{startupName}</b>.
                <button className="enlace" onClick={() => setNuevo(startupName)}>
                  Cambiar el nombre
                </button>
              </p>
            ) : (
              <form
                className="renombrar campo"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!nuevo.trim()) return;
                  cambiarNombre(nuevo);
                  setNuevo(null);
                }}
              >
                <label htmlFor="nombre-startup">Nombre de tu startup</label>
                <input id="nombre-startup" value={nuevo} maxLength={60} autoFocus autoComplete="off" onChange={(e) => setNuevo(e.target.value)} />
                <p className="ayuda">También lo cambiamos en tus respuestas y en los textos que ya escribiste.</p>
                <div className="fila">
                  <button className="btn sin" disabled={!nuevo.trim()}>
                    Guardar nombre
                  </button>
                  <button type="button" className="btn liso" onClick={() => setNuevo(null)}>
                    Cancelar
                  </button>
                </div>
              </form>
            )}
          </div>
          <Claqueta startup={startupName} bloque={sigue?.numero ?? 9} escena={nombreSigue || "El cierre"} viva />
        </section>

        <section className="actos-in tablero" aria-label="Los nueve bloques">
          {[1, 2, 3].map((a) => (
            <div key={a}>
              <h2>
                Acto {a}, {TONOS[a].toLowerCase()}
              </h2>
              {blocks.slice(a * 3 - 3, a * 3).map((b) => {
                const listo = terminados.includes(b.numero);
                return (
                  <button key={b.numero} className={cn("bloque", listo && "listo", b === sigue && "sigue")} onClick={() => onAbrir(b.numero)}>
                    <span className="bloque-n">{listo ? <Check size={18} aria-hidden="true" /> : b.numero}</span>
                    <span>
                      <b>{titulo(b.nombre)}</b>
                      <small>{estado(b.numero)}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </section>

        <HiPitch lugar="tablero" principal={!sigue} />

        <div className="tablero-pie">
          <button
            className="enlace"
            onClick={async () => {
              await flushSave();
              await signOut();
              navigate("/");
            }}
          >
            Cerrar sesión
          </button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button className="enlace">Borrar todo y empezar de nuevo</button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Borrar todo tu pitch?</AlertDialogTitle>
              <AlertDialogDescription>Se borran tus respuestas y tus nueve bloques. No se pueden recuperar.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Conservar mi pitch</AlertDialogCancel>
              <AlertDialogAction onClick={onReset} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Borrar todo
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        </div>
      </div>
      <Pie />
    </div>
  );
}
