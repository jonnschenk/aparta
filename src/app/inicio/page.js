import { ViewTransition } from "react";
import Link from "next/link";
import styles from "../sitio.module.css";
import inicio from "./inicio.module.css";

// La portada de Aparta, a la que se llega desde la bienvenida («/»). No lee
// nada de la base ni de la sesión, así que es totalmente estática.
// Entra deslizándose desde la derecha («nav-forward») y, al regresar a la
// bienvenida, sale hacia la derecha («nav-back»); las dos animaciones ya
// viven en globals.css. Cualquier otra navegación no anima nada.
export default function Inicio() {
  return (
    <ViewTransition
      enter={{ "nav-forward": "nav-forward", default: "none" }}
      exit={{ "nav-back": "nav-back", default: "none" }}
      default="none"
    >
      <main id="contenido" tabIndex={-1} className={`${styles.pantalla} ${inicio.portada}`}>
        <header className={styles.encabezado}>
          {/* Flecha y «Aparta» son un solo enlace: tocar cualquiera de los
              dos regresa a la bienvenida. */}
          <Link
            href="/"
            transitionTypes={["nav-back"]}
            className={inicio.regresar}
            aria-label="Aparta: regresar a la bienvenida"
          >
            <span className={inicio.flecha} aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path
                  d="M12.5 4.5 7 10l5.5 5.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className={styles.marca}>Aparta</span>
          </Link>
        </header>

        {/* En el celular, título y pasos van al centro de la pantalla; en
            escritorio este contenedor desaparece (display: contents) y cada
            parte toma su lugar en la cuadrícula de dos columnas. */}
        <div className={inicio.cuerpo}>
          <h1 className={`${styles.titulo} ${inicio.titulo}`}>
            Aparta: se aparta cuando se paga.
          </h1>
          <ol className={`${styles.pasos} ${inicio.pasos}`}>
            <li className={styles.paso}>
              El vendedor publica su prenda y comparte su liga.
            </li>
            <li className={styles.paso}>
              El comprador la aparta y paga el anticipo con CoDi.
            </li>
            <li className={styles.paso}>
              La pieza queda apartada solo cuando el pago llega.
            </li>
          </ol>
        </div>

        <div className={`${styles.acciones} ${inicio.acciones}`}>
          <Link href="/vender" className={styles.boton}>
            Soy vendedor
          </Link>
          <Link href="/p/camiseta-negra" className={styles.liga}>
            Ver prenda de ejemplo
          </Link>
        </div>
      </main>
    </ViewTransition>
  );
}
