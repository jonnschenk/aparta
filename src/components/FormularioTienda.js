"use client";

import { useActionState } from "react";
import Link from "next/link";
import { guardarTienda } from "../app/vender/panel/acciones";
import { MAX_INSTAGRAM, MAX_NOMBRE_TIENDA } from "../lib/validarTienda";
import styles from "../app/sitio.module.css";

// Formulario «Tu tienda». Es cliente para mostrar «Guardando…» y los
// errores sin recargar. Quien decide si los datos sirven es el server
// action guardarTienda; aquí solo se limita lo que cabe en cada campo.
// tienda: los valores actuales (al editar) o null (la primera vez).
export default function FormularioTienda({ tienda = null, editando = false }) {
  const [estado, accion, guardando] = useActionState(guardarTienda, null);
  const errores = estado?.errores ?? {};
  const valor = (campo) => estado?.textos?.[campo] ?? tienda?.[campo] ?? "";

  return (
    <form action={accion} className={styles.formulario}>
      <label className={styles.etiquetaCampo}>
        Nombre de la tienda
        <input
          className={styles.campo}
          name="nombre"
          required
          maxLength={MAX_NOMBRE_TIENDA}
          autoComplete="organization"
          defaultValue={valor("nombre")}
          aria-invalid={errores.nombre ? true : undefined}
          aria-describedby={errores.nombre ? "error-nombre-tienda" : undefined}
        />
      </label>
      {errores.nombre && (
        <p id="error-nombre-tienda" className={styles.aviso} role="alert">
          {errores.nombre}
        </p>
      )}

      <label className={styles.etiquetaCampo}>
        Instagram (opcional, sin @)
        <input
          className={styles.campo}
          name="instagram"
          maxLength={MAX_INSTAGRAM + 1 /* por si alguien escribe la @ */}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          defaultValue={valor("instagram")}
          aria-invalid={errores.instagram ? true : undefined}
          aria-describedby={errores.instagram ? "error-instagram" : undefined}
        />
      </label>
      {errores.instagram && (
        <p id="error-instagram" className={styles.aviso} role="alert">
          {errores.instagram}
        </p>
      )}

      {errores.general && (
        <p className={styles.aviso} role="alert">
          {errores.general}
        </p>
      )}

      <button type="submit" className={styles.boton} disabled={guardando}>
        {guardando ? "Guardando…" : "Guardar tienda"}
      </button>
      {editando && (
        <Link href="/vender/panel" className={styles.liga}>
          Cancelar
        </Link>
      )}
    </form>
  );
}
