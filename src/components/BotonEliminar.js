"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { eliminarPrenda } from "../app/vender/panel/acciones";
import styles from "../app/sitio.module.css";

// «Eliminar» con confirmación en dos pasos. El primer toque solo pregunta;
// el segundo («Sí, eliminar») manda el formulario a la server action, que
// vuelve a revisar todo en el servidor (sesión, dueño, estado y cuenta demo).
// Del navegador solo viaja el id de la prenda.
export default function BotonEliminar({ prendaId, nombre }) {
  const [confirmando, setConfirmando] = useState(false);
  const pregunta = useRef(null);
  const boton = useRef(null);
  // Para devolver el foco a «Eliminar» solo al cancelar, no al cargar.
  const cancelado = useRef(false);

  // Al preguntar, el foco pasa al texto para que el lector de pantalla lo
  // lea; al cancelar, regresa al botón «Eliminar».
  useEffect(() => {
    if (confirmando) {
      pregunta.current?.focus();
    } else if (cancelado.current) {
      cancelado.current = false;
      boton.current?.focus();
    }
  }, [confirmando]);

  function cancelar() {
    cancelado.current = true;
    setConfirmando(false);
  }

  if (!confirmando) {
    return (
      <div className={styles.filaLiga}>
        <button
          ref={boton}
          type="button"
          className={styles.botonSecundario}
          onClick={() => setConfirmando(true)}
        >
          Eliminar
        </button>
      </div>
    );
  }

  return (
    <form action={eliminarPrenda} className={styles.confirmar}>
      <input type="hidden" name="prendaId" value={prendaId} />
      <p ref={pregunta} tabIndex={-1} role="status" className={styles.aviso}>
        ¿Eliminar &quot;{nombre}&quot;? Su liga dejará de funcionar.
      </p>
      <div className={styles.filaLiga}>
        <BotonConfirmar />
        <button type="button" className={styles.botonSecundario} onClick={cancelar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

// Mientras el servidor archiva, el botón dice «Eliminando…» y no se puede
// volver a tocar (así no se manda dos veces).
function BotonConfirmar() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={styles.botonSecundario} disabled={pending}>
      {pending ? "Eliminando…" : "Sí, eliminar"}
    </button>
  );
}
