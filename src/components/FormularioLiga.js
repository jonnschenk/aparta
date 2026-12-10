"use client";

import { useActionState } from "react";
import { enviarLiga } from "../app/vender/acciones";
import styles from "../app/sitio.module.css";

// El formulario de correo. Es un componente cliente porque muestra estados
// que cambian sin recargar la página: enviando, «Revisa tu correo» o error.
// useActionState conecta el formulario con el server action enviarLiga y
// nos da su último resultado (estado) y si está corriendo (enviando).
export default function FormularioLiga({ errorInicial = "" }) {
  const [estado, accion, enviando] = useActionState(enviarLiga, null);

  if (estado?.estado === "enviado") {
    return (
      <div className={styles.enviado} role="status">
        <h2 className={styles.subtitulo}>Revisa tu correo</h2>
        <p className={styles.texto}>
          Te mandamos una liga a <strong>{estado.correo}</strong>. Ábrela en este
          mismo teléfono o computadora para entrar. Dura una hora.
        </p>
      </div>
    );
  }

  const error = estado?.estado === "error" ? estado.mensaje : errorInicial;

  return (
    <form action={accion} className={styles.formulario}>
      <label className={styles.etiquetaCampo}>
        Tu correo
        <input
          className={styles.campo}
          type="email"
          name="correo"
          autoComplete="email"
          inputMode="email"
          required
          defaultValue={estado?.correo ?? ""}
          aria-invalid={estado?.estado === "error" ? true : undefined}
          aria-describedby={error ? "error-liga" : undefined}
        />
      </label>

      {error && (
        <p id="error-liga" className={styles.aviso} role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className={styles.boton}
        disabled={enviando}
        aria-busy={enviando}
      >
        {enviando ? (
          <>
            {/* Mientras se manda la liga, el loader va DENTRO del botón:
                los dos puntos de la marca laten, igual que en «Apartar».
                El texto lo lee el lector de pantalla; se ve solo si la
                persona pidió reducir el movimiento. */}
            <span className={styles.puntos} aria-hidden="true">
              <span />
              <span />
            </span>
            <span className={styles.textoEspera}>Enviando tu liga…</span>
          </>
        ) : (
          "Enviarme la liga"
        )}
      </button>
    </form>
  );
}
