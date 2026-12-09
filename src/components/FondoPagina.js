"use client";

import { useLayoutEffect } from "react";

// Pone el fondo de TODA la página (html y body) del color de la pantalla
// visible. Safari en iPhone muestra ese fondo detrás de su barra de abajo y
// al estirar la página: si no coincide, se ve una franja de otro color.
// Va dentro de cada pantalla. Next deja ocultas las pantallas ya visitadas,
// y React vuelve a correr este efecto cada vez que una reaparece, así que
// el fondo siempre es el de la que se ve (las reglas :has() del CSS no lo
// logran: también «ven» las pantallas ocultas). No dibuja nada.
export default function FondoPagina({ color }) {
  useLayoutEffect(() => {
    document.documentElement.style.backgroundColor = color;
    document.body.style.backgroundColor = color;
  }, [color]);
  return null;
}
