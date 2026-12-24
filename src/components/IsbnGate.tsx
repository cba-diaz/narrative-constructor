import { useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Claqueta } from "@/components/Claqueta";
import { Pie } from "@/components/LandingPage";
import { usePitchStore } from "@/hooks/usePitchStore";
import { useTitulo } from "@/hooks/useTitulo";

const STORAGE_KEY = "pdp_isbn_unlocked";
const VALID_ISBN = "9789560309358";
const AMAZON_URL = "https://www.amazon.com/-/es/dp/B0HMW9GQSL";
const LIBRO_URL = "https://pitchdepelicula.com";

export function isPitchUnlocked() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

interface IsbnGateProps {
  onUnlock: () => void;
  onBack?: () => void;
}

export function IsbnGate({ onUnlock, onBack }: IsbnGateProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = code.replace(/[^0-9Xx]/g, "").toUpperCase();
    if (!normalized) return setError("Escribe el ISBN que aparece en tu libro.");
    if (normalized !== VALID_ISBN) return setError("Ese número no coincide. Son 13 dígitos y empieza con 978.");
    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch {
      // sin almacenamiento local, se vuelve a pedir la próxima vez
    }
    onUnlock();
  };

  return (
    <AuthShell titulo="Imprimir tu pitch" bloque={9} escena="El cierre" onBack={onBack}>
      <h1>Imprime tu pitch con tu libro</h1>
      <p className="ayuda">La hoja para imprimir es para lectores del libro. Escribe el ISBN, está en la contraportada junto al código de barras.</p>
      <form onSubmit={handleSubmit} noValidate>
        <Casilla id="isbn" etiqueta="ISBN del libro" error={error}>
          <input
            id="isbn"
            inputMode="numeric"
            autoComplete="off"
            value={code}
            maxLength={20}
            aria-invalid={!!error}
            onChange={(e) => {
              setCode(e.target.value);
              setError(null);
            }}
          />
        </Casilla>
        <button type="submit" className="btn ancho-total">
          Abrir la hoja para imprimir
        </button>
      </form>
      <div className="aparte">
        <p>¿Todavía no tienes el libro?</p>
        <ComprarLibro />
      </div>
    </AuthShell>
  );
}

export function ComprarLibro() {
  return (
    <div className="fila">
      <a className="btn sin" href={LIBRO_URL} target="_blank" rel="noopener noreferrer">
        Comprarlo en Chile
      </a>
      <a className="btn sin" href={AMAZON_URL} target="_blank" rel="noopener noreferrer">
        Comprarlo en Amazon
      </a>
    </div>
  );
}

/** Etiqueta, campo y error, siempre en el mismo orden */
export function Casilla({ id, etiqueta, error, lado, children }: { id: string; etiqueta: string; error?: string | null; lado?: ReactNode; children: ReactNode }) {
  return (
    <div className="casilla">
      <div className="casilla-top">
        <label htmlFor={id}>{etiqueta}</label>
        {lado}
      </div>
      {children}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface AuthShellProps {
  titulo: string;
  escena?: string;
  bloque?: number;
  startup?: string;
  onBack?: () => void;
  children: ReactNode;
}

/** Marco de las pantallas de cuenta: el formulario a un lado y la claqueta saliéndose por el otro */
export function AuthShell({ titulo, escena = "El problema", bloque = 1, startup, onBack, children }: AuthShellProps) {
  const { data } = usePitchStore();
  useTitulo(titulo);
  return (
    <div className="papel cuenta-pag">
      <div className="ancho cuenta-in">
        <header className="nav">
          <Link to="/">
            <strong>Startups de Película</strong>
          </Link>
        </header>
        <main className="cuenta-form entra">
          {onBack && (
            <button className="btn liso volver" onClick={onBack}>
              <ArrowLeft size={18} />
              Volver a mi pitch
            </button>
          )}
          {children}
        </main>
        <Claqueta startup={startup || data.startupName} bloque={bloque} escena={escena} />
      </div>
      <Pie />
    </div>
  );
}
