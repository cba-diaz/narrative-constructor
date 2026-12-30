import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Constructor } from "@/components/Constructor";
import { HubPage } from "@/components/HubPage";
import { IsbnGate, isPitchUnlocked } from "@/components/IsbnGate";
import { LandingPage } from "@/components/LandingPage";
import { PitchView } from "@/components/PitchView";
import { contexto, frase, textoBloque } from "@/data/guion";
import { useAuth } from "@/hooks/useAuth";
import { usePitchStore } from "@/hooks/usePitchStore";
import { STARTUP_KEY, leerStartup } from "@/lib/startup";

type View = "landing" | "hub" | "editor" | "pitch";

const Index = () => {
  const { user, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  // El pitch completo es gratis; el ISBN del libro solo abre la hoja para imprimir
  const [lector, setLector] = useState(() => isPitchUnlocked());
  const pidiendoIsbn = searchParams.get("libro") === "1";
  const { data, isLoading: dataLoading, loadFailed, setUserInfo, setCurrentBlock, getCompletedBlocks, resetData, hasStarted } = usePitchStore();

  // La vista sale siempre de la dirección, así el botón "atrás" del navegador funciona
  const v = searchParams.get("view");
  const currentView: View = v === "hub" || v === "editor" || v === "pitch" ? v : "landing";
  const s = parseInt(searchParams.get("section") || "");
  const editingBlock = s >= 1 && s <= 9 ? s : 1;

  const navigateTo = useCallback(
    (view: View, section?: number, paso?: string, replace = false) => {
      const params = new URLSearchParams();
      if (view !== "landing") params.set("view", view);
      if (view === "editor" && section) params.set("section", String(section));
      if (view === "editor" && paso) params.set("paso", paso);
      setSearchParams(params, { replace });
    },
    [setSearchParams],
  );

  const meta = (user?.user_metadata ?? {}) as Record<string, string | undefined>;
  const nombre = (data.userName || meta.full_name || meta.name || "").trim();
  const startup = (data.startupName || leerStartup() || meta.startup_name || "").trim();

  const handleStart = useCallback(
    (userName: string, startupName: string) => {
      setUserInfo(userName, startupName);
      try {
        localStorage.removeItem(STARTUP_KEY);
      } catch {
        // sin almacenamiento local no hay nada que limpiar
      }
      navigateTo("editor", 1, undefined, true);
    },
    [setUserInfo, navigateTo],
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      if (currentView !== "landing") navigateTo("landing", undefined, undefined, true);
      return;
    }
    if (dataLoading || loadFailed) return;
    if (hasStarted) {
      if (currentView === "landing") navigateTo("hub", undefined, undefined, true);
    } else if (nombre && startup) {
      // Ya sabemos su nombre y su startup: directo a la primera pregunta
      handleStart(nombre, startup);
    } else if (currentView !== "landing") {
      navigateTo("landing", undefined, undefined, true);
    }
  }, [authLoading, dataLoading, loadFailed, user, hasStarted, currentView, navigateTo, nombre, startup, handleStart]);

  const abrir = useCallback(
    (n: number) => {
      setCurrentBlock(n);
      navigateTo("editor", n);
    },
    [setCurrentBlock, navigateTo],
  );

  const c = useMemo(() => contexto(data.startupName, data.sections, data.userName), [data.startupName, data.sections, data.userName]);
  const textos = useMemo(() => {
    const out: Record<number, string> = {};
    for (let n = 1; n <= 9; n++) {
      const kit = data.pitchKit[n]?.content;
      out[n] = textoBloque(n, c, kit?.trim() ? kit : data.blocks[n] || "");
    }
    return out;
  }, [c, data.pitchKit, data.blocks]);

  if (authLoading || (user && dataLoading)) {
    return (
      <div className="papel cargando" role="status">
        Abriendo tu pitch
      </div>
    );
  }

  if (currentView === "hub" && user) {
    return (
      <HubPage
        startupName={data.startupName}
        c={c}
        terminados={getCompletedBlocks()}
        onAbrir={abrir}
        onVerPitch={() => navigateTo("pitch")}
        onReset={async () => {
          await resetData();
          navigateTo("landing", undefined, undefined, true);
        }}
      />
    );
  }

  if (currentView === "editor" && user) {
    return (
      <Constructor
        key={editingBlock}
        numero={editingBlock}
        paso={searchParams.get("paso")}
        irPaso={(p, reemplazar) => navigateTo("editor", editingBlock, p, reemplazar)}
        onVolver={() => navigateTo("hub")}
        onSiguiente={() => (editingBlock === 9 ? navigateTo("pitch") : abrir(editingBlock + 1))}
      />
    );
  }

  if (currentView === "pitch" && user) {
    if (pidiendoIsbn && !lector) {
      return (
        <IsbnGate
          onUnlock={() => {
            setLector(true);
            navigateTo("pitch", undefined, undefined, true);
          }}
          onBack={() => navigateTo("pitch", undefined, undefined, true)}
        />
      );
    }
    return (
      <PitchView
        userName={data.userName}
        startupName={data.startupName}
        apertura={frase("", c.v("1_1", "max_8"))}
        textos={textos}
        lector={lector}
        onPedirLibro={() => setSearchParams({ view: "pitch", libro: "1" })}
        onBack={() => navigateTo("hub")}
        onEditar={(n) => navigateTo("editor", n, "escena")}
      />
    );
  }

  return <LandingPage onStart={handleStart} conSesion={!!user} nombre={nombre} startup={startup} />;
};

export default Index;
