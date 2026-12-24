import { useEffect } from "react";
import { Link } from "react-router-dom";
import { AuthShell } from "@/components/IsbnGate";

export default function NotFound() {
  // La dirección responde 200, así que se pide aparte que no la indexen
  useEffect(() => {
    const m = document.createElement("meta");
    m.name = "robots";
    m.content = "noindex";
    document.head.appendChild(m);
    return () => m.remove();
  }, []);
  return (
    <AuthShell titulo="Página no encontrada" escena="Escena perdida">
      <h1>Esta escena no existe</h1>
      <p className="ayuda">La dirección cambió o tiene un error.</p>
      <Link to="/" className="btn">
        Volver al inicio
      </Link>
    </AuthShell>
  );
}
