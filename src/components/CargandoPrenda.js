import { ViewTransition } from "react";
import tarjeta from "./TarjetaPrenda.module.css";
import styles from "./CargandoPrenda.module.css";
import FondoPagina from "./FondoPagina";

// Lo que se ve mientras llega la prenda (se lee en vivo de la base). Usa el
// mismo armazón que TarjetaPrenda (fondo blanco, encabezado, marco 3:4 de
// la foto, nombre, talla y botón) en siluetas niebla: así, al llegar, la
// tarjeta aparece en su lugar en vez de saltar desde una pantalla gris con
// «Cargando…». Cuando llega, la silueta se desvanece («cargando-sale», en
// globals.css) y la tarjeta entra con su propia animación escalonada.
export default function CargandoPrenda() {
  return (
    <ViewTransition exit="cargando-sale" default="none">
      <main id="contenido" tabIndex={-1} className={tarjeta.pantalla}>
        <FondoPagina color="#ffffff" />
        <p role="status" className={styles.oculto}>
          Cargando la prenda…
        </p>
        <div className={tarjeta.encabezado} aria-hidden="true">
          <span className={`${styles.bloque} ${styles.logo}`} />
          <span className={`${styles.bloque} ${styles.etiqueta}`} />
        </div>
        <div className={tarjeta.zonaFoto} aria-hidden="true">
          <div className={tarjeta.marco} />
        </div>
        <div className={tarjeta.detalle} aria-hidden="true">
          <span className={`${styles.bloque} ${styles.titulo}`} />
          <span className={`${styles.bloque} ${styles.talla}`} />
          <span className={`${styles.bloque} ${styles.boton}`} />
        </div>
      </main>
    </ViewTransition>
  );
}
