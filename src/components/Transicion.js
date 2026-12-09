import { ViewTransition } from "react";

// Cómo entra y sale una pantalla al navegar. Cada <Link> dice hacia dónde va
// con transitionTypes: "nav-forward" (más adentro de la app) o "nav-back"
// (de regreso). Sin tipo (un router.refresh(), un Suspense que se resuelve)
// no se anima nada. Las animaciones viven en globals.css.
// Va en cada página, no en el layout: el layout no se desmonta al navegar,
// así que ahí nunca habría entrada ni salida.
export const DESLIZAR = {
  enter: { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" },
  exit: { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" },
  default: "none",
};

export default function Transicion({ children }) {
  return <ViewTransition {...DESLIZAR}>{children}</ViewTransition>;
}
