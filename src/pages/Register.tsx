import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AuthShell } from "@/components/IsbnGate";
import { RegistroForm } from "@/components/RegistroForm";
import { leerStartup } from "@/lib/startup";

export default function Register() {
  const { state } = useLocation();
  const [startup, setStartup] = useState<string>(() => state?.startup || leerStartup());

  if (state?.enviado) {
    return (
      <AuthShell titulo="Revisa tu correo" startup={startup}>
        <h1>Revisa tu correo</h1>
        <p className="ayuda">
          Te enviamos un enlace a <b>{state.enviado}</b>. Ábrelo y sigues directo con la primera pregunta. Si no llega en unos minutos, mira en la carpeta de spam.
        </p>
        <Link to="/login" className="btn sin">
          Ya lo confirmé, entrar
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell titulo="Crea tu cuenta" startup={startup}>
      <h1>Crea tu cuenta y escribe tu pitch</h1>
      <p className="ayuda">Es gratis. Tu pitch queda guardado y puedes seguir después, en cualquier equipo.</p>
      <RegistroForm startup={startup} setStartup={setStartup} />
      <p className="cambio">
        ¿Ya tienes cuenta? <Link to="/login">Entrar</Link>
      </p>
    </AuthShell>
  );
}
