import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AuthShell } from "@/components/IsbnGate";
import { supabase } from "@/integrations/supabase/client";
import { PRIVACY_CONTACT_EMAIL } from "@/lib/consent";

/** Baja de los correos. Pide un clic, porque algunos antivirus abren solos los enlaces de cada correo */
export default function Baja() {
  const [params] = useSearchParams();
  const token = params.get("t") ?? "";
  const [estado, setEstado] = useState<"" | "enviando" | "lista" | "fallo">(token ? "" : "fallo");

  const confirmar = async () => {
    setEstado("enviando");
    const { error } = await supabase.functions.invoke(`seguimiento?baja=${encodeURIComponent(token)}`, { method: "POST" });
    setEstado(error ? "fallo" : "lista");
  };

  return (
    <AuthShell titulo="Darme de baja" escena="El cierre" bloque={9}>
      {estado === "lista" ? (
        <>
          <h1>Listo, no te escribiremos más</h1>
          <p className="ayuda">Tu cuenta y tu pitch siguen guardados.</p>
        </>
      ) : (
        <>
          <h1>¿Dejar de recibir nuestros correos?</h1>
          <p className="ayuda">Tu cuenta y tu pitch siguen guardados, y puedes volver a escribir cuando quieras.</p>
          {estado === "fallo" ? (
            <p className="error" role="alert">
              No pudimos darte de baja con este enlace. Escríbenos a {PRIVACY_CONTACT_EMAIL} y lo hacemos por ti.
            </p>
          ) : (
            <button className="btn" onClick={confirmar} disabled={estado === "enviando"}>
              {estado === "enviando" ? "Guardando" : "No quiero más correos"}
            </button>
          )}
        </>
      )}
    </AuthShell>
  );
}
