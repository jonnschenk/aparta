import EnlacePantalla from "../components/EnlacePantalla";
import styles from "./sitio.module.css";
import FondoPagina from "../components/FondoPagina";

// Página de «no encontrada» para toda la app: una dirección que no existe y
// también la liga de una prenda que no existe o que su vendedor eliminó
// (/p/[id] llama a notFound()). Es de servidor y sin JavaScript propio,
// porque Next la incluye con todas las páginas.
export const metadata = {
  title: "No encontrada · Aparta",
};

export default function NoEncontrada() {
  return (
    <main id="contenido" tabIndex={-1} className={styles.pantalla}>
      <FondoPagina color="#eef1f2" />
      <header className={styles.encabezado}>
        <EnlacePantalla direccion="atras" href="/inicio" className={styles.marca}>
          Aparta
        </EnlacePantalla>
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
        <EnlacePantalla direccion="atras" href="/inicio" className={styles.boton}>
          Ir al inicio
        </EnlacePantalla>
      </div>
    </main>
  );
}
