import { useState } from "react";
import { Link } from "react-router-dom";
import { Correo } from "@/components/CuentaCampos";
import { AuthShell } from "@/components/IsbnGate";
import { useAuth } from "@/hooks/useAuth";
import { translateAuthError } from "@/lib/translateAuthError";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const { resetPassword } = useAuth();
  const vencido = new URLSearchParams(window.location.search).has("vencido");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Revisa el correo, le falta algo.");
    setIsLoading(true);
    const { error: err } = await resetPassword(email.trim());
    setIsLoading(false);
    if (err) return setError(translateAuthError(err.message));
    setEnviado(true);
  };

  return (
    <AuthShell titulo="Cambiar contraseña">
      <h1>{enviado ? "Revisa tu correo" : "Cambia tu contraseña"}</h1>
      {enviado ? (
        <p className="ayuda">
          Si <b>{email}</b> tiene una cuenta, te llegará un enlace para crear una contraseña nueva.
        </p>
      ) : (
        <>
          <p className="ayuda">{vencido ? "Ese enlace ya no sirve. Escribe tu correo y te enviamos otro." : "Escribe tu correo y te enviamos un enlace."}</p>
          <form onSubmit={handleSubmit} noValidate>
            <Correo
              valor={email}
              error={error}
              cambiar={(v) => {
                setEmail(v);
                setError("");
              }}
            />
            <button type="submit" className="btn ancho-total" disabled={isLoading}>
              {isLoading ? "Enviando" : "Enviar enlace"}
            </button>
          </form>
        </>
      )}
      <p className="cambio">
        <Link to="/login">Volver a entrar</Link>
      </p>
    </AuthShell>
  );
}
