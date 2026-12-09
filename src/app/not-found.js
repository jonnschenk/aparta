import Link from "next/link";
import Transicion from "../components/Transicion";
import styles from "./sitio.module.css";

// Página de «no encontrada» para toda la app: una dirección que no existe y
// también la liga de una prenda que no existe o que su vendedor eliminó
// (/p/[id] llama a notFound()). Es de servidor y sin JavaScript propio,
// porque Next la incluye con todas las páginas.
export const metadata = {
  title: "No encontrada · Aparta",
};

export default function NoEncontrada() {
  return (
    <Transicion>
      <main id="contenido" tabIndex={-1} className={styles.pantalla}>
        <header className={styles.encabezado}>
          <Link href="/inicio" transitionTypes={["nav-back"]} className={styles.marca}>
            Aparta
          </Link>
        </header>

        <p className={styles.etiqueta}>Página no encontrada</p>
        <h1 className={`${styles.titulo} ${styles.tituloNoEncontrada}`}>
          No encontramos esta página.
        </h1>
        <p className={styles.texto}>
          Puede que la liga esté mal escrita o que la prenda ya no esté a la
          venta.
        </p>

        <div className={`${styles.acciones} ${styles.accionesNoEncontrada}`}>
          <Link href="/inicio" transitionTypes={["nav-back"]} className={styles.boton}>
            Ir al inicio
          </Link>
        </div>
      </main>
    </Transicion>
  );
}
