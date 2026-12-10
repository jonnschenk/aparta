"use client";

import { useActionState, useEffect, useRef } from "react";
import { confirmarEntrega } from "../app/vender/panel/acciones";
import styles from "../app/sitio.module.css";

// La entrega de una prenda pagada, en su tarjeta del panel. Sin entregar:
// el campo «Código de entrega» y el botón «Confirmar entrega». Entregada:
// «Entregada el {fecha}». Es el MISMO componente en los dos casos: al
// confirmar, el servidor vuelve a dibujar el panel (refresh) y aquí solo
// cambia lo de adentro, así el foco y el aviso no se pierden.
// Del navegador solo viajan el id de la prenda y el código escrito; quién
// vende y el código correcto los revisa la server action en la base.
export default function EntregaPrenda({ prendaId, entregadaTexto = "" }) {
  const [estado, accion, confirmando] = useActionState(confirmarEntrega, null);
  const aviso = useRef(null);
  const campo = useRef(null);

  // Al confirmar, el foco pasa al aviso «Entregada…» para que el lector de
  // pantalla lo lea (el campo y el botón ya no existen). Si el código no
  // coincide, el foco vuelve al campo para corregirlo.
  useEffect(() => {
    if (estado?.ok) {
      aviso.current?.focus();
    } else if (estado?.error) {
      campo.current?.focus();
    }
  }, [estado]);

  if (entregadaTexto || estado?.ok) {
    return (
      <p ref={aviso} tabIndex={-1} role="status" className={styles.entregada}>
        {entregadaTexto ? `Entregada el ${entregadaTexto}` : "Entregada"}
      </p>
    );
  }

  const idCampo = `codigo-${prendaId}`;
  const idError = `error-codigo-${prendaId}`;

  return (
    <form action={accion} className={styles.entrega}>
      <input type="hidden" name="prendaId" value={prendaId} />
      <label className={styles.etiquetaCampo} htmlFor={idCampo}>
        Código de entrega
      </label>
      <div className={styles.filaEntrega}>
        {/* Sin defaultValue: tras un intento fallido, React limpia el
            formulario y el campo queda listo para escribir otra vez. */}
        <input
          ref={campo}
          id={idCampo}
          name="codigo"
          className={`${styles.campo} ${styles.campoCodigo}`}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          maxLength={12}
          aria-invalid={estado?.error ? true : undefined}
          aria-describedby={estado?.error ? idError : undefined}
        />
        <button type="submit" className={styles.botonConfirmar} disabled={confirmando}>
          {confirmando ? "Confirmando…" : "Confirmar entrega"}
        </button>
      </div>
      {estado?.error && (
        <p id={idError} className={styles.aviso} role="alert">
          {estado.error}
        </p>
      )}
    </form>
  );
}
