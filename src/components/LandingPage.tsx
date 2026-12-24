import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { blocks } from "@/data/blocks";
import { TONOS, titulo } from "@/data/guion";
import { Claqueta } from "@/components/Claqueta";
import { useTitulo } from "@/hooks/useTitulo";

export const STARTUP_KEY = "sdp_startup";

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
  const navigate = useNavigate();
  useTitulo("Escribe el pitch de tu startup");

  const empezar = (e: React.FormEvent) => {
    e.preventDefault();
    const s = startupName.trim();
    if (!s) {
      setError("Escribe el nombre de tu startup. Si todavía no lo tienes, pon uno provisorio.");
      document.getElementById("startup")?.focus();
      return;
    }
    if (conSesion && !userName.trim()) {
      setError("Escribe tu nombre para seguir.");
      document.getElementById("persona")?.focus();
      return;
    }
    setCerrada(true);
    setToma((t) => t + 1);
    window.setTimeout(() => {
      setCerrada(false);
      if (conSesion) return onStart(userName.trim(), s);
      try {
        localStorage.setItem(STARTUP_KEY, s);
      } catch {
        // sin almacenamiento local, el nombre se pide después
      }
      navigate("/register", { state: { startup: s } });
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
            <h1>Escribe el pitch de tu startup, toma por toma</h1>
            <p className="bajada">
              Respondes menos de 40 preguntas cortas, una a la vez, y tu guión se escribe solo. Es el cuaderno de trabajo del libro Pitch de Película.
            </p>
            <form onSubmit={empezar} noValidate>
              {conSesion && !nombre && (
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
                  {conSesion ? "Empezar mi pitch" : "Registrarme y empezar"}
                </button>
                {!conSesion && (
                  <Link className="btn sin" to="/login">
                    Ya tengo cuenta
                  </Link>
                )}
              </div>
            </form>
            <p className="letra">
              <b>Escribir los nueve bloques es gratis.</b> {!conSesion && "Te registras con tu nombre y tu correo, y autorizas que te contactemos. "}Para ver e imprimir el pitch completo necesitas el{" "}
              <a href="https://pitchdepelicula.com">libro</a>.
            </p>
          </div>
          <Claqueta startup={startupName} bloque={1} escena="El problema" toma={toma} cerrada={cerrada} />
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
          <div className="hoja">
            <h3>1. El problema</h3>
            <p>Carlos tiene 24 años. Es mesero y vive en Medellín, Colombia.</p>
            <p className="actual">Carlos quiere ser técnico en refrigeración, porque vio que pagan tres veces más.</p>
            <p className="hueco" />
            <p className="hueco corto" />
          </div>
        </div>
      </section>

      <section className="ancho actos">
        <h2>Nueve bloques en tres actos</h2>
        <div className="actos-in">
          {[1, 2, 3].map((a) => (
            <div key={a}>
              <h3>
                Acto {a}, {TONOS[a].toLowerCase()}
              </h3>
              <ol start={a * 3 - 2}>
                {blocks.slice(a * 3 - 3, a * 3).map((b) => (
                  <li key={b.numero}>
                    <b>{titulo(b.nombre)}</b>
                    <span>{b.pregunta}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
        <button
          className="btn sin"
          onClick={() => {
            window.scrollTo({ top: 0, behavior: "smooth" });
            document.getElementById("startup")?.focus({ preventScroll: true });
          }}
        >
          Empezar por el primero
        </button>
      </section>
      <Pie />
    </div>
  );
}

export function Pie() {
  return (
    <footer className="ancho pie">
      <a href="https://pitchdepelicula.com">pitchdepelicula.com</a>
      <Link to="/privacidad">Privacidad</Link>
    </footer>
  );
}
