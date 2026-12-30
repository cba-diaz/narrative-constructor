import { cn } from "@/lib/utils";

const AGENDA = `https://app.cal.com/sebastian-diaz-m/15min?notes=${encodeURIComponent("Vengo de Startups de Película.")}`;
const sitio = (lugar: string) => `https://hipitch.pro/es?utm_source=startupsdepelicula&utm_medium=referral&utm_campaign=${lugar}`;

const TEXTOS = {
  portada: {
    titulo: "¿Ya tienes fecha para presentar?",
    texto: "Escribe tu pitch aquí y ensáyalo con Sebastián Díaz, autor de Pitch de Película. En HiPitch ha entrenado a más de 1.500 fundadores, y los primeros 15 minutos son gratis.",
  },
  tablero: {
    titulo: "¿Tienes una presentación pronto?",
    texto: "Ensaya con Sebastián Díaz, autor del libro. Los primeros 15 minutos son gratis.",
  },
  avance: {
    titulo: "Ensáyalo con Sebastián Díaz",
    texto: "No tienes que terminarlo para empezar a ensayar. En 15 minutos gratis ven tu fecha, tu público y qué le falta a tu pitch.",
  },
  final: {
    titulo: "Ensáyalo con Sebastián Díaz",
    texto: "Tu guión ya está escrito, ahora hay que decirlo frente a alguien. En 15 minutos gratis ven tu fecha, tu público y qué le falta a tu pitch.",
  },
} as const;

/** Paso siguiente al pitch escrito: el entrenamiento de hipitch.pro */
export function HiPitch({ lugar, principal }: { lugar: keyof typeof TEXTOS; principal?: boolean }) {
  const t = TEXTOS[lugar];
  return (
    <div className="hipitch">
      <h2>{t.titulo}</h2>
      <p>{t.texto}</p>
      <div className="fila">
        <a className={cn("btn", !principal && "sin")} href={AGENDA} target="_blank" rel="noopener noreferrer">
          Agendar 15 minutos gratis
        </a>
        <a className="btn liso" href={sitio(lugar === "avance" ? "final" : lugar)} target="_blank" rel="noopener">
          Conocer HiPitch
        </a>
      </div>
    </div>
  );
}
