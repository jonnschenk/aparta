"use client";

import { useSyncExternalStore } from "react";
import EnlacePantalla, { alCambiarDesde, leerDesde } from "./EnlacePantalla";

// Flecha para regresar desde la página de una prenda.
//  - Si la persona llegó desde otra pantalla de Aparta (la portada, su
//    panel), regresa a esa pantalla.
//  - Si no, y es la prenda de ejemplo (porDefecto), regresa a la portada.
//  - Si no (un comprador que llegó por la liga de Instagram), no aparece:
//    no hay a dónde regresar dentro del sitio.
// En el servidor no hay sessionStorage: ahí solo cuenta porDefecto.
const sinDesde = () => null;

export default function RegresarPrenda({ porDefecto = null, className, children }) {
  const desde = useSyncExternalStore(alCambiarDesde, leerDesde, sinDesde);
  const destino =
    desde && desde !== window.location.pathname ? desde : porDefecto;

  if (!destino) return null;
  return (
    <EnlacePantalla
      href={destino}
      direccion="atras"
      className={className}
      aria-label="Regresar"
    >
      {children}
    </EnlacePantalla>
  );
}
