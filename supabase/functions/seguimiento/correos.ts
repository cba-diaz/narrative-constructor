// Textos de los correos de seguimiento. Sin dependencias, para poder probarlos fuera del servidor.
export type Tipo = "bienvenida" | "a_medias" | "terminado";
export interface Datos {
  tipo: Tipo;
  nombre: string;
  startup: string;
  /** Primer bloque sin terminar, de 1 a 9 */
  bloque: number;
  baja: string;
}

const SITIO = "https://startupsdepelicula.com";
const AGENDA = `https://app.cal.com/sebastian-diaz-m/15min?notes=${encodeURIComponent("Vengo del correo de Startups de Película.")}`;
const BLOQUES = ["El problema", "La solución", "El superpoder", "La tracción", "El mercado", "El modelo", "La petición", "El equipo", "El cierre"];

const enlace = (campana: string) => `${SITIO}/?utm_source=correo&utm_medium=seguimiento&utm_campaign=${campana}`;
const limpio = (t: string, max: number) => t.replace(/\s+/g, " ").trim().slice(0, max);
export const escapar = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function armarCorreo(d: Datos): { asunto: string; html: string; texto: string } {
  const nombre = limpio(d.nombre, 60).split(" ")[0];
  const startup = limpio(d.startup, 60) || "tu startup";
  const n = Math.min(9, Math.max(1, d.bloque || 1));
  const saludo = nombre ? `Hola, ${nombre}:` : "Hola:";

  const c = {
    bienvenida: {
      asunto: `El pitch de ${startup} ya tiene primera página`,
      previa: "Son nueve bloques y puedes parar cuando quieras.",
      antes: [
        `Ya puedes escribir el pitch de ${startup}. Son nueve bloques de preguntas cortas y cada respuesta agrega una línea a tu guión.`,
        'Empieza por el problema. Piensa en una persona real que lo vive, con nombre, edad y ciudad. Es más fácil escribir sobre Carla, que administra una ferretería en Temuco, que sobre "las pymes".',
        "Si no sabes una respuesta, sáltala. Todo queda guardado en tu cuenta.",
      ],
      boton: ["Escribir el primer bloque", enlace("bienvenida")],
      despues: [] as string[],
      firma: "Autor de Pitch de Película",
    },
    a_medias: {
      asunto: `${startup} quedó en el bloque ${n}`,
      previa: "Lo que escribiste sigue guardado.",
      antes: [
        `Dejaste el pitch de ${startup} en "${BLOQUES[n - 1]}". Lo que escribiste sigue ahí y puedes continuar desde esa misma pregunta.`,
        "Si te trabaste, responde como se lo contarías a un amigo y sigue. Después lees el bloque en voz alta y cambias lo que no suene a ti. Un borrador imperfecto se corrige; una página en blanco, no.",
      ],
      boton: ["Seguir con mi pitch", enlace("a_medias")],
      despues: ["Si algo no se entiende o no funciona, responde este correo y cuéntame dónde quedaste."],
      firma: "Autor de Pitch de Película",
    },
    terminado: {
      asunto: `Ahora hay que decir en voz alta el pitch de ${startup}`,
      previa: "Te ofrezco 15 minutos gratis para revisarlo.",
      antes: [
        `Terminaste los nueve bloques de ${startup}. Ya tienes el guión, y ahora falta contarlo frente a alguien.`,
        "Léelo tres veces en voz alta y toma el tiempo. Marca las frases donde te quedas sin aire o donde tienes que explicar algo que no está escrito. Esas son las que hay que cambiar.",
        "Si tienes una presentación cerca, agenda 15 minutos gratis conmigo. Vemos la fecha, a quién le vas a presentar y qué le falta a tu pitch. En HiPitch he entrenado a más de 1.500 fundadores.",
      ],
      boton: ["Agendar 15 minutos gratis", AGENDA],
      despues: ["Si prefieres seguir por tu cuenta, el libro Pitch de Película explica cada bloque con ejemplos de cine: https://pitchdepelicula.com"],
      firma: "HiPitch",
    },
  }[d.tipo];

  const motivo = "Recibes este correo porque creaste una cuenta en startupsdepelicula.com y autorizaste que te contactemos.";
  const texto = [saludo, ...c.antes, `${c.boton[0]}: ${c.boton[1]}`, ...c.despues, `Sebastián Díaz Mesa\n${c.firma}`, `${motivo} Si no quieres recibir más, date de baja aquí: ${d.baja}`].join("\n\n");

  const p = (t: string) =>
    `<p style="margin:0 0 18px">${escapar(t).replace("https://pitchdepelicula.com", '<a href="https://pitchdepelicula.com" style="color:#1a1814">pitchdepelicula.com</a>')}</p>`;
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapar(c.asunto)}</title></head>
<body style="margin:0;background:#f3ecdf;color:#1a1814">
<div style="display:none;max-height:0;overflow:hidden">${escapar(c.previa)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 0 16px;font:600 18px Georgia,serif">Startups de Película</td></tr>
<tr><td style="background:#fffdf8;border:1px solid #ddd4c3;padding:36px 32px;font:17px/1.6 Helvetica,Arial,sans-serif;color:#1a1814">
${p(saludo)}${c.antes.map(p).join("")}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 26px"><tr><td style="background:#a9cbde;border-radius:6px"><a href="${escapar(c.boton[1])}" style="display:inline-block;padding:14px 24px;color:#1a1814;font-weight:600;text-decoration:none">${c.boton[0]}</a></td></tr></table>
${c.despues.map(p).join("")}<p style="margin:0">Sebastián Díaz Mesa<br><span style="color:#5f5a51">${c.firma}</span></p>
</td></tr>
<tr><td style="padding:20px 4px;font:13px/1.6 Helvetica,Arial,sans-serif;color:#5f5a51">${motivo} <a href="${escapar(d.baja)}" style="color:#5f5a51">Darme de baja</a></td></tr>
</table></td></tr></table></body></html>`;
  return { asunto: c.asunto, html, texto };
}
