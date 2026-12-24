/** Nombre de la startup escrito antes de tener cuenta; se recupera al entrar. */
export const STARTUP_KEY = "sdp_startup";

export const leerStartup = () => {
  try {
    return localStorage.getItem(STARTUP_KEY) || "";
  } catch {
    return "";
  }
};

export const guardarStartup = (nombre: string) => {
  try {
    localStorage.setItem(STARTUP_KEY, nombre);
  } catch {
    // sin almacenamiento local, el nombre viaja con la cuenta o se pide después
  }
};
