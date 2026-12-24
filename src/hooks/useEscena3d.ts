import { useEffect, useState } from "react";
import type { RefObject } from "react";

export const sinMovimiento = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const POSE = { rx: 5, ry: 17 };

/** Inclina un objeto con el mouse o, en pantallas táctiles, con el desplazamiento. Se detiene al llegar. */
export function useInclinacion(ref: RefObject<HTMLElement>, activa: boolean) {
  useEffect(() => {
    const el = ref.current;
    if (!activa || !el || sinMovimiento()) return;
    const meta = { ...POSE };
    const hoy = { ...POSE };
    let cuadro = 0;
    const paso = () => {
      hoy.rx += (meta.rx - hoy.rx) * 0.12;
      hoy.ry += (meta.ry - hoy.ry) * 0.12;
      el.style.setProperty("--rx", `${hoy.rx.toFixed(2)}deg`);
      el.style.setProperty("--ry", `${hoy.ry.toFixed(2)}deg`);
      cuadro = Math.abs(meta.rx - hoy.rx) + Math.abs(meta.ry - hoy.ry) > 0.05 ? requestAnimationFrame(paso) : 0;
    };
    const mover = () => {
      if (!cuadro) cuadro = requestAnimationFrame(paso);
    };
    const mouse = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || window.scrollY > window.innerHeight) return;
      meta.ry = POSE.ry - (e.clientX / window.innerWidth - 0.5) * 18;
      meta.rx = POSE.rx + (e.clientY / window.innerHeight - 0.5) * 12;
      mover();
    };
    const bajar = () => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
      const p = Math.min(1, Math.max(0, 1 - r.top / window.innerHeight));
      meta.ry = 26 - p * 20;
      meta.rx = 14 - p * 12;
      mover();
    };
    const conMouse = window.matchMedia("(pointer: fine)").matches;
    if (conMouse) window.addEventListener("pointermove", mouse, { passive: true });
    else {
      window.addEventListener("scroll", bajar, { passive: true });
      bajar();
    }
    return () => {
      window.removeEventListener("pointermove", mouse);
      window.removeEventListener("scroll", bajar);
      cancelAnimationFrame(cuadro);
    };
  }, [ref, activa]);
}

/** Escribe en --p cuánto ha entrado el elemento en pantalla, de 0 a 1 */
export function useAvance(ref: RefObject<HTMLElement>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || sinMovimiento()) return;
    let cuadro = 0;
    const medir = () => {
      cuadro = 0;
      const alto = window.innerHeight;
      // Se mide el contenedor, que no gira: medir la hoja cambiaría con su propia inclinación
      const arriba = (el.parentElement as HTMLElement).getBoundingClientRect().top;
      el.style.setProperty("--p", Math.min(1, Math.max(0, (alto - arriba) / (alto * 0.62))).toFixed(3));
    };
    const pedir = () => {
      if (!cuadro) cuadro = requestAnimationFrame(medir);
    };
    medir();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    return () => {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
      cancelAnimationFrame(cuadro);
    };
  }, [ref]);
}

/** Pasa a true la primera vez que el elemento se ve */
export function useEnVista(ref: RefObject<HTMLElement>, parte = 0.5) {
  const [vista, setVista] = useState(() => sinMovimiento() || typeof IntersectionObserver === "undefined");
  useEffect(() => {
    if (vista || !ref.current) return;
    const o = new IntersectionObserver(([e]) => e.isIntersecting && setVista(true), { threshold: parte });
    o.observe(ref.current);
    return () => o.disconnect();
  }, [ref, vista, parte]);
  return vista;
}
