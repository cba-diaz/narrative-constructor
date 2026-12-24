import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BotonGoogle, Clave, Correo } from "@/components/CuentaCampos";
import { AuthShell } from "@/components/IsbnGate";
import { useAuth } from "@/hooks/useAuth";
import { lovable } from "@/integrations/lovable";
import { translateAuthError } from "@/lib/translateAuthError";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) errs.email = "Revisa el correo, le falta algo.";
    if (!password) errs.password = "Escribe tu contraseña.";
    setErrors(errs);
    const primero = Object.keys(errs)[0];
    if (primero) return document.getElementById(primero)?.focus();
    setIsLoading(true);
    const { error } = await signIn(email.trim(), password);
    setIsLoading(false);
    if (error) return setErrors({ general: translateAuthError(error.message) });
    navigate("/");
  };

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    const { error } = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    setIsGoogleLoading(false);
    if (error) setErrors({ general: translateAuthError(error.message) });
  };

  return (
    <AuthShell titulo="Entrar">
      <h1>Sigue con tu pitch</h1>
      <p className="ayuda">Está donde lo dejaste.</p>
      <form onSubmit={handleSubmit} noValidate>
        <Correo
          valor={email}
          error={errors.email}
          cambiar={(v) => {
            setEmail(v);
            setErrors({});
          }}
        />
        <Clave
          valor={password}
          error={errors.password}
          cambiar={(v) => {
            setPassword(v);
            setErrors({});
          }}
          lado={<Link to="/forgot-password">La olvidé</Link>}
        />
        {errors.general && (
          <p className="error" role="alert">
            {errors.general}
          </p>
        )}
        <button type="submit" className="btn ancho-total" disabled={isLoading}>
          {isLoading ? "Entrando" : "Entrar"}
        </button>
        <BotonGoogle onClick={handleGoogleSignIn} cargando={isGoogleLoading} />
      </form>
      <p className="cambio">
        ¿No tienes cuenta? <Link to="/register">Crear una</Link>
      </p>
    </AuthShell>
  );
}
