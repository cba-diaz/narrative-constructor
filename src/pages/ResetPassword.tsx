import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clave } from "@/components/CuentaCampos";
import { AuthShell } from "@/components/IsbnGate";
import { useAuth } from "@/hooks/useAuth";
import { translateAuthError } from "@/lib/translateAuthError";

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [lista, setLista] = useState(false);
  const { updatePassword, session } = useAuth();
  const navigate = useNavigate();

  // Sin sesión después de unos segundos, el enlace venció
  useEffect(() => {
    if (session) return;
    const t = setTimeout(() => navigate("/forgot-password?vencido=1", { replace: true }), 2500);
    return () => clearTimeout(t);
  }, [session, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) return setError("Usa al menos 6 caracteres.");
    setIsLoading(true);
    const { error: err } = await updatePassword(password);
    setIsLoading(false);
    if (err) return setError(translateAuthError(err.message));
    setLista(true);
    setTimeout(() => navigate("/"), 1500);
  };

  return (
    <AuthShell titulo="Contraseña nueva">
      <h1>{lista ? "Contraseña cambiada" : "Escribe tu contraseña nueva"}</h1>
      {lista ? (
        <p className="ayuda">Volvemos a tu pitch.</p>
      ) : (
        <form onSubmit={handleSubmit} noValidate>
          <Clave
            valor={password}
            error={error}
            nueva
            cambiar={(v) => {
              setPassword(v);
              setError("");
            }}
          />
          <button type="submit" className="btn ancho-total" disabled={isLoading}>
            {isLoading ? "Guardando" : "Guardar contraseña"}
          </button>
        </form>
      )}
    </AuthShell>
  );
}
