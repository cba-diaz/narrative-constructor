import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { z } from "zod";
import { ConsentFields, CONSENT_REQUIRED_ERROR, casillaPendiente } from "@/components/ConsentFields";
import { BotonGoogle, Clave, Correo } from "@/components/CuentaCampos";
import { AuthShell, Casilla } from "@/components/IsbnGate";
import { STARTUP_KEY } from "@/components/LandingPage";
import { useAuth } from "@/hooks/useAuth";
import { lovable } from "@/integrations/lovable";
import { CONSENT_VERSION, savePendingConsent } from "@/lib/consent";
import { translateAuthError } from "@/lib/translateAuthError";

const registerSchema = z.object({
  fullName: z.string().trim().min(2, { message: "Escribe tu nombre." }).max(100),
  email: z.string().trim().email({ message: "Revisa el correo, le falta algo." }).max(255),
  password: z.string().min(6, { message: "Usa al menos 6 caracteres." }).max(72),
});

const guardado = () => {
  try {
    return localStorage.getItem(STARTUP_KEY) || "";
  } catch {
    return "";
  }
};

export default function Register() {
  const { state } = useLocation();
  const startup: string = state?.startup || guardado();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [contactAccepted, setContactAccepted] = useState(false);
  const { signUp } = useAuth();
  const falta = casillaPendiente(consentAccepted, contactAccepted);

  const limpiar = (k: string) => setErrors((p) => ({ ...p, [k]: "", general: "" }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = registerSchema.safeParse({ fullName, email, password });
    const errs: Record<string, string> = {};
    if (!result.success) result.error.errors.forEach((x) => (errs[x.path[0] as string] ??= x.message));
    if (falta) errs.consent = CONSENT_REQUIRED_ERROR;
    setErrors(errs);
    const primero = ["fullName", "email", "password"].find((k) => errs[k]) ?? falta;
    if (primero) return document.getElementById(primero)?.focus();

    setIsLoading(true);
    savePendingConsent("registro-email");
    const { error } = await signUp(email.trim(), password, fullName.trim(), {
      ...(startup ? { startup_name: startup } : {}),
      pdp_consent: { version: CONSENT_VERSION, accepted_at: new Date().toISOString() },
    });
    setIsLoading(false);
    if (error) return setErrors({ general: translateAuthError(error.message) });
    setEmailSent(true);
  };

  const handleGoogleSignIn = async () => {
    if (falta) {
      setErrors({ consent: CONSENT_REQUIRED_ERROR });
      document.getElementById(falta)?.focus();
      return;
    }
    savePendingConsent("registro-google");
    setIsGoogleLoading(true);
    const { error } = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    setIsGoogleLoading(false);
    if (error) setErrors({ general: translateAuthError(error.message) });
  };

  if (emailSent) {
    return (
      <AuthShell titulo="Revisa tu correo" startup={startup}>
        <h1>Revisa tu correo</h1>
        <p className="ayuda">
          Te enviamos un enlace a <b>{email}</b>. Ábrelo y sigues directo con la primera pregunta. Si no llega en unos minutos, mira en la carpeta de spam.
        </p>
        <Link to="/login" className="btn sin">
          Ya lo confirmé, entrar
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell titulo="Crea tu cuenta" startup={startup}>
      <h1>{startup ? `Guardemos el pitch de ${startup}` : "Crea tu cuenta"}</h1>
      <p className="ayuda">El constructor es gratis y funciona con registro. Tu pitch queda guardado y puedes seguir después, en cualquier equipo.</p>
      <form onSubmit={handleSubmit} noValidate>
        <Casilla id="fullName" etiqueta="Tu nombre" error={errors.fullName}>
          <input
            id="fullName"
            value={fullName}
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
        <ConsentFields
          accepted={consentAccepted}
          contact={contactAccepted}
          onAcceptedChange={(v) => {
            setConsentAccepted(v);
            if (v) limpiar("consent");
          }}
          onContactChange={(v) => {
            setContactAccepted(v);
            if (v) limpiar("consent");
          }}
          error={errors.consent || undefined}
          disabled={isLoading || isGoogleLoading}
        />
        {errors.general && (
          <p className="error" role="alert">
            {errors.general}
          </p>
        )}
        <button type="submit" className="btn ancho-total" disabled={isLoading}>
          {isLoading ? "Creando tu cuenta" : "Crear cuenta y empezar"}
        </button>
        <BotonGoogle onClick={handleGoogleSignIn} cargando={isGoogleLoading} />
      </form>
      <p className="cambio">
        ¿Ya tienes cuenta? <Link to="/login">Entrar</Link>
      </p>
    </AuthShell>
  );
}
