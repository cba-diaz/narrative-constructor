import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { ConsentFields, CONSENT_REQUIRED_ERROR, casillaPendiente } from "@/components/ConsentFields";
import { BotonGoogle, Clave, Correo } from "@/components/CuentaCampos";
import { Casilla } from "@/components/IsbnGate";
import { useAuth } from "@/hooks/useAuth";
import { lovable } from "@/integrations/lovable";
import { CONSENT_VERSION, savePendingConsent } from "@/lib/consent";
import { guardarStartup } from "@/lib/startup";
import { translateAuthError } from "@/lib/translateAuthError";

const esquema = z.object({
  startup: z.string().trim().min(1, { message: "Escribe el nombre de tu startup, aunque sea provisorio." }).max(60),
  fullName: z.string().trim().min(2, { message: "Escribe tu nombre." }).max(100),
  email: z.string().trim().email({ message: "Revisa el correo, le falta algo." }).max(255),
  password: z.string().min(6, { message: "Usa al menos 6 caracteres." }).max(72),
});
const ORDEN = ["startup", "fullName", "email", "password"];

interface Props {
  startup: string;
  setStartup: (v: string) => void;
  /** Avisa mientras se crea la cuenta, para cerrar la claqueta */
  alEnviar?: (enviando: boolean) => void;
}

/** Registro completo: datos, las dos autorizaciones y Google. Lo usan la portada y /register */
export function RegistroForm({ startup, setStartup, alEnviar }: Props) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [abriendoGoogle, setAbriendoGoogle] = useState(false);
  const [datos, setDatos] = useState(false);
  const [contacto, setContacto] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const falta = casillaPendiente(datos, contacto);

  const limpiar = (k: string) => setErrors((p) => ({ ...p, [k]: "", general: "" }));

  const crear = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = esquema.safeParse({ startup, fullName, email, password });
    const errs: Record<string, string> = {};
    if (!r.success) r.error.errors.forEach((x) => (errs[x.path[0] as string] ??= x.message));
    if (falta) errs.consent = CONSENT_REQUIRED_ERROR;
    setErrors(errs);
    const primero = ORDEN.find((k) => errs[k]) ?? falta;
    if (primero) return document.getElementById(primero)?.focus();

    setEnviando(true);
    alEnviar?.(true);
    guardarStartup(startup.trim());
    savePendingConsent("registro-email");
    const { error, conSesion } = await signUp(email.trim(), password, fullName.trim(), {
      startup_name: startup.trim(),
      pdp_consent: { version: CONSENT_VERSION, accepted_at: new Date().toISOString() },
    });
    setEnviando(false);
    if (error) alEnviar?.(false);
    if (error) return setErrors({ general: translateAuthError(error.message) });
    if (conSesion) return navigate("/");
    navigate("/register", { state: { startup: startup.trim(), enviado: email.trim() } });
    window.scrollTo(0, 0);
  };

  const conGoogle = async () => {
    const errs: Record<string, string> = {};
    if (!startup.trim()) errs.startup = "Escribe el nombre de tu startup, aunque sea provisorio.";
    if (falta) errs.consent = CONSENT_REQUIRED_ERROR;
    if (errs.startup || falta) {
      setErrors(errs);
      document.getElementById(errs.startup ? "startup" : falta!)?.focus();
      return;
    }
    guardarStartup(startup.trim());
    savePendingConsent("registro-google");
    setAbriendoGoogle(true);
    const { error } = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    setAbriendoGoogle(false);
    if (error) setErrors({ general: translateAuthError(error.message) });
  };

  return (
    <form className="registro" onSubmit={crear} noValidate>
      <Casilla id="startup" etiqueta="Nombre de tu startup" error={errors.startup}>
        <input
          id="startup"
          value={startup}
          maxLength={60}
          autoComplete="organization"
          aria-invalid={!!errors.startup}
          onChange={(e) => {
            setStartup(e.target.value);
            limpiar("startup");
          }}
        />
      </Casilla>
      <Casilla id="fullName" etiqueta="Tu nombre" error={errors.fullName}>
        <input
          id="fullName"
          value={fullName}
          maxLength={100}
          autoComplete="name"
          aria-invalid={!!errors.fullName}
          onChange={(e) => {
            setFullName(e.target.value);
            limpiar("fullName");
          }}
        />
      </Casilla>
      <Correo
        valor={email}
        error={errors.email}
        cambiar={(v) => {
          setEmail(v);
          limpiar("email");
        }}
      />
      <Clave
        valor={password}
        error={errors.password}
        nueva
        cambiar={(v) => {
          setPassword(v);
          limpiar("password");
        }}
      />
      <div className="registro-ancho">
        <ConsentFields
          accepted={datos}
          contact={contacto}
          onAcceptedChange={(v) => {
            setDatos(v);
            if (v) limpiar("consent");
          }}
          onContactChange={(v) => {
            setContacto(v);
            if (v) limpiar("consent");
          }}
          error={errors.consent || undefined}
          disabled={enviando || abriendoGoogle}
        />
        {errors.general && (
          <p className="error" role="alert">
            {errors.general}
          </p>
        )}
      </div>
      <button type="submit" className="btn ancho-total" disabled={enviando}>
        {enviando ? "Creando tu cuenta" : "Escribir mi pitch gratis"}
      </button>
      <BotonGoogle onClick={conGoogle} cargando={abriendoGoogle} />
    </form>
  );
}
