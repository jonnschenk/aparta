"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

// Un enlace que cambia de pantalla en dos tiempos, como una app:
//  1. El contenido de la pantalla actual se desvanece y se recorre un poco.
//  2. Ya que se fue, Next cambia de ruta y el contenido nuevo entra
//     deslizándose desde el lado que indica `direccion` ("adelante" o
//     "atras"), escalonado.
// Las dos pantallas nunca se ven al mismo tiempo. Se anima el CONTENIDO, no
// el fondo: así no hay destellos de color entre dos pantallas del mismo
// fondo. No usa View Transitions: en Safari, junto con las pantallas que
// Next deja ocultas en la página, se mezclaban las dos pantallas.
// Las animaciones viven en globals.css. Con «reducir movimiento» el cambio
// es inmediato.
const SALIDA_MS = 180;
// Lo que tarda el contenido nuevo en entrar, con su escalonado.
const ENTRADA_MS = 750;
// Si la ruta nueva tarda mucho o falla, la pantalla actual vuelve a verse.
const ESPERA_MAXIMA_MS = 8000;

function pantallaVisible() {
  return [...document.querySelectorAll("#contenido")].find(
    (el) => el.getClientRects().length > 0,
  );
}

export default function EnlacePantalla({ href, direccion = "adelante", ...resto }) {
  const router = useRouter();

  // onNavigate solo corre en navegaciones dentro del sitio: abrir en otra
  // pestaña (Cmd + clic) sigue funcionando como siempre.
  function alNavegar(evento) {
    const actual = pantallaVisible();
    const sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!actual || sinMovimiento) return; // Next navega como siempre

    evento.preventDefault();
    const raiz = document.documentElement;
    raiz.dataset.nav = direccion;
    actual.classList.add("pantalla-sale");

    setTimeout(() => {
      router.push(href);
      const inicio = performance.now();

      // Espera a que Next oculte la pantalla vieja; entonces le quita la
      // clase (si la persona regresa, debe verse completa). Cuando la nueva
      // termina de entrar, quita la dirección para que ningún otro cambio
      // (como pasar de la tarjeta al pago) repita la entrada.
      function revisar() {
        const sigueVisible = actual.isConnected && actual.getClientRects().length > 0;
        if (sigueVisible && performance.now() - inicio < ESPERA_MAXIMA_MS) {
          requestAnimationFrame(revisar);
          return;
        }
        actual.classList.remove("pantalla-sale");
        setTimeout(() => {
          if (raiz.dataset.nav === direccion) delete raiz.dataset.nav;
        }, ENTRADA_MS);
      }
      requestAnimationFrame(revisar);
    }, SALIDA_MS);
  }

  return <Link href={href} onNavigate={alNavegar} {...resto} />;
}
