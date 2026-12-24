import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Actos } from "@/components/Actos";
import { Claqueta } from "@/components/Claqueta";
import { HiPitch } from "@/components/HiPitch";
import { RegistroForm } from "@/components/RegistroForm";
import { useAvance, useEnVista } from "@/hooks/useEscena3d";
import { useTitulo } from "@/hooks/useTitulo";
import { cn } from "@/lib/utils";

interface Props {
  onStart: (userName: string, startupName: string) => void;
  conSesion: boolean;
  nombre: string;
  startup: string;
}

export function LandingPage({ onStart, conSesion, nombre, startup }: Props) {
  const [startupName, setStartupName] = useState(startup);
  const [userName, setUserName] = useState(nombre);
  const [error, setError] = useState("");
  const [toma, setToma] = useState(1);
  const [cerrada, setCerrada] = useState(false);
  useTitulo("Escribe el pitch de tu startup");

  const empezar = (e: React.FormEvent) => {
    e.preventDefault();
    const s = startupName.trim();
    if (!s) {
      setError("Escribe el nombre de tu startup. Si todavía no lo tienes, pon uno provisorio.");
      document.getElementById("startup")?.focus();
      return;
    }
    if (!userName.trim()) {
      setError("Escribe tu nombre para seguir.");
      document.getElementById("persona")?.focus();
      return;
    }
    setCerrada(true);
    setToma((t) => t + 1);
    window.setTimeout(() => {
      setCerrada(false);
      onStart(userName.trim(), s);
    }, 420);
  };

  return (
    <div className="papel">
      <section className="portada">
        <div className="ancho">
          <header className="nav">
            <strong>Startups de Película</strong>
          </header>
          <div className="portada-txt">
            <h1>Sal con el pitch de tu startup escrito, gratis</h1>
            <p className="bajada">
              Respondes menos de 40 preguntas cortas, una a la vez, y tu guión se escribe solo. Al terminar lo lees completo y te lo llevas.
            </p>
            {conSesion ? (
            <form onSubmit={empezar} noValidate>
              {!nombre && (
                <>
                  <label htmlFor="persona">¿Cómo te llamas?</label>
                  <input id="persona" value={userName} maxLength={100} autoComplete="name" onChange={(e) => setUserName(e.target.value)} />
                </>
              )}
              <label htmlFor="startup">¿Cómo se llama tu startup?</label>
              <input
                id="startup"
                value={startupName}
                maxLength={60}
                autoComplete="organization"
                aria-invalid={!!error}
                aria-describedby={error ? "startup-error" : undefined}
                onChange={(e) => {
                  setStartupName(e.target.value);
                  setError("");
                }}
              />
              {error && (
                <p className="error" id="startup-error" role="alert">
                  {error}
                </p>
              )}
              <div className="fila">
                <button className="btn" type="submit">
                  Empezar mi pitch
                </button>
              </div>
            </form>
            ) : (
              <>
                <RegistroForm startup={startupName} setStartup={setStartupName} alEnviar={(si) => {
                  setCerrada(si);
                  if (si) setToma((t) => t + 1);
                }} />
                <p className="cambio">
                  ¿Ya tienes cuenta? <Link to="/login">Entrar</Link>
                </p>
              </>
            )}
          </div>
          <Claqueta startup={startupName} bloque={1} escena="El problema" toma={toma} cerrada={cerrada} viva />
        </div>
      </section>

      <section className="noche como">
        <div className="ancho como-in">
          <div>
            <h2>Respondes una pregunta y aparece una línea de tu pitch</h2>
            <p>La frase ya viene empezada y tienes un ejemplo a la vista. Si no sabes algo, la saltas y vuelves otro día: todo se guarda solo.</p>
            <p className="como-pregunta">
              <span>¿Qué quiere lograr Carlos?</span>
              <b>Carlos quiere</b> ser técnico en refrigeración, porque vio que pagan tres veces más
            </p>
          </div>
          <HojaDemo />
        </div>
      </section>

      <section className="ancho actos">
        <h2>Nueve bloques en tres actos</h2>
        <Actos />
        <button
          className="btn sin"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: "smooth" });
            document.getElementById("startup")?.focus({ preventScroll: true });
          }}
        >
          Escribir el mío
        </button>
      </section>

      <section className="noche venta">
        <div className="ancho">
          <HiPitch lugar="portada" />
        </div>
      </section>
      <Pie />
    </div>
  );
}

const LINEAS = [
  { texto: "Carlos tiene 24 años. Es mesero y vive en Medellín, Colombia." },
  { texto: "Carlos quiere ser técnico en refrigeración, porque vio que pagan tres veces más.", actual: true },
];

/** La hoja se levanta con el desplazamiento y después se escribe palabra por palabra */
function HojaDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const vista = useEnVista(ref, 0.6);
  useAvance(ref);
  let n = 0;
  return (
    <div className="mesa">
      <div className={cn("hoja levanta", vista && "escribe")} ref={ref}>
        <h3>1. El problema</h3>
        {LINEAS.map((l) => (
          <p key={l.texto} className={cn(l.actual && "actual")}>
            {l.texto.split(" ").map((p, k) => (
              <span key={k} className="palabra" style={{ "--n": n++ } as React.CSSProperties}>
                {p}{" "}
              </span>
            ))}
          </p>
        ))}
        <p className="hueco" aria-hidden="true" />
        <p className="hueco corto" aria-hidden="true" />
      </div>
    </div>
  );
}

export function Pie() {
  return (
    <footer className="ancho pie">
      <a href="https://pitchdepelicula.com">pitchdepelicula.com</a>
      <a href="https://hipitch.pro/es?utm_source=startupsdepelicula&utm_medium=referral&utm_campaign=pie">hipitch.pro</a>
      <Link to="/privacidad">Privacidad</Link>
    </footer>
  );
}
