import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useTitulo } from "@/hooks/useTitulo";
import { useUserRole } from "@/hooks/useUserRole";
import { supabase } from "@/integrations/supabase/client";
import { FILTROS, aCsv, armarContactos } from "@/lib/contactos";
import type { Contacto, FilaPerfil, FilaPermiso, FilaPitch, Filtro } from "@/lib/contactos";

const TRAMO = 1000;

/** La base entrega hasta 1.000 filas por consulta: se piden tramos hasta terminar */
async function todas<T>(tabla: string, columnas: string, orden: string): Promise<T[]> {
  const filas: T[] = [];
  for (let i = 0; ; i += TRAMO) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabase as any).from(tabla).select(columnas).order(orden).range(i, i + TRAMO - 1);
    if (error) throw error;
    filas.push(...(data as T[]));
    if (data.length < TRAMO) return filas;
  }
}

const fecha = (iso: string) => (iso ? new Date(iso).toLocaleDateString("es-CL", { day: "numeric", month: "short", year: "numeric" }) : "");

export default function Admin() {
  const { user, loading: cargandoSesion } = useAuth();
  const { isAdmin, loading: cargandoRol } = useUserRole();
  const [contactos, setContactos] = useState<Contacto[] | null>(null);
  const [falla, setFalla] = useState(false);
  const [intento, setIntento] = useState(0);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busca, setBusca] = useState("");
  useTitulo("Contactos");

  useEffect(() => {
    if (!isAdmin) return;
    let vigente = true;
    setFalla(false);
    Promise.all([
      todas<FilaPerfil>("profiles", "user_id, full_name, email, created_at", "user_id"),
      todas<FilaPitch>("pitch_data", "user_id, user_name, startup_name, blocks, sections, pitch_kit, updated_at", "user_id"),
      todas<FilaPermiso>("data_consents", "user_id, marketing_opt_in, accepted_at, revoked_at", "id"),
    ])
      .then(([p, t, a]) => vigente && setContactos(armarContactos(p, t, a)))
      .catch(() => vigente && setFalla(true));
    return () => {
      vigente = false;
    };
  }, [isAdmin, intento]);

  const lista = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return (contactos ?? []).filter((c) => FILTROS[filtro].pasa(c) && (!q || `${c.nombre} ${c.correo} ${c.startup}`.toLowerCase().includes(q)));
  }, [contactos, filtro, busca]);

  if (cargandoSesion || cargandoRol) return <div className="papel cargando" role="status">Abriendo</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/" replace />;

  const descargar = () => {
    const url = URL.createObjectURL(new Blob([aCsv(lista)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `contactos-${filtro}-${new Date().toLocaleDateString("sv-SE")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="papel">
      <div className="ancho contactos">
        <header className="nav">
          <Link to="/">
            <strong>Startups de Película</strong>
          </Link>
        </header>
        <main>
          <h1>Contactos</h1>
          {falla ? (
            <div role="alert">
              <p className="bajada">No pudimos cargar los contactos. Revisa tu conexión.</p>
              <button className="btn" onClick={() => setIntento((n) => n + 1)}>
                Reintentar
              </button>
            </div>
          ) : !contactos ? (
            <p className="bajada" role="status">
              Cargando los contactos
            </p>
          ) : (
            <>
              <p className="bajada">
                {contactos.length} personas registradas. {contactos.filter(FILTROS.permiso.pasa).length} autorizaron que las contactes y {contactos.filter(FILTROS.terminados.pasa).length} terminaron su pitch.
              </p>
              <div className="contactos-barra">
                <label>
                  <span>Mostrar</span>
                  <select value={filtro} onChange={(e) => setFiltro(e.target.value as Filtro)}>
                    {Object.entries(FILTROS).map(([k, f]) => (
                      <option key={k} value={k}>
                        {f.etiqueta} ({contactos.filter(f.pasa).length})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="crece">
                  <span>Buscar</span>
                  <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} />
                </label>
                <button className="btn" onClick={descargar} disabled={!lista.length}>
                  Descargar {lista.length} para Excel
                </button>
              </div>
              {lista.length ? (
                <div className="contactos-tabla" tabIndex={0} role="region" aria-label="Lista de contactos">
                  <table>
                    <thead>
                      <tr>
                        <th>Persona</th>
                        <th>Startup</th>
                        <th>Registro</th>
                        <th>Avance</th>
                        <th>Contacto</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lista.map((c) => (
                        <tr key={c.id}>
                          <td>
                            <b>{c.nombre || "Sin nombre"}</b>
                            <span>{c.correo}</span>
                          </td>
                          <td>{c.startup || "Sin empezar"}</td>
                          <td>{fecha(c.registro)}</td>
                          <td>{c.bloques} de 9</td>
                          <td>{c.permiso ? `Sí, desde el ${fecha(c.permiso)}` : "No ha autorizado"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="bajada">Nadie coincide con esa búsqueda.</p>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
