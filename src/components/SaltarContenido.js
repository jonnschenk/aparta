"use client";

// «Saltar al contenido»: el primer enlace de cada página. Solo se ve al
// llegar con el teclado (Tab) y lleva el foco directo al <main>, sin pasar
// por el encabezado.
//
// Next guarda las pantallas que ya visitaste ocultas en la página (para
// volver rápido), así que puede haber más de un #contenido a la vez. Por
// eso, al tocarlo, se busca el que SÍ se ve. Sin JavaScript funciona como
// un enlace normal a #contenido.
export default function SaltarContenido() {
  function saltar(evento) {
    const destino = [...document.querySelectorAll("#contenido")]
      .filter((el) => el.getClientRects().length > 0)
      .pop();
    if (!destino) return;
    evento.preventDefault();
    destino.focus();
  }

  return (
    <a href="#contenido" className="saltar" onClick={saltar}>
      Saltar al contenido
    </a>
  );
}
