"use client";

import { useEffect, useState } from "react";
import styles from "../app/sitio.module.css";

// Botón que copia la liga pública de una prenda. Es cliente porque usa el
// portapapeles del navegador (navigator.clipboard), que no existe en el
// servidor. Al copiar dice «Copiada» unos segundos.
export default function CopiarLiga({ ruta }) {
  const [copiada, setCopiada] = useState(false);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    if (!copiada) return;
    const reloj = setTimeout(() => setCopiada(false), 2500);
    return () => clearTimeout(reloj);
  }, [copiada]);

  async function copiar() {
    try {
      // La liga completa con el dominio donde estás (localhost o Vercel).
      await navigator.clipboard.writeText(new URL(ruta, location.origin).href);
      setFallo(false);
      setCopiada(true);
    } catch {
      setFallo(true);
    }
  }

  return (
    <>
      <button
        type="button"
        className={`${styles.botonSecundario} ${styles.copiar}`}
        onClick={copiar}
      >
        {copiada ? "Copiada" : "Copiar liga"}
      </button>
      {/* El lector de pantalla anuncia el resultado. */}
      <span className={styles.soloLector} role="status">
        {copiada ? "Liga copiada" : fallo ? "No pude copiar la liga" : ""}
      </span>
    </>
  );
}
