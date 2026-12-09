import { ViewTransition } from "react";
import Link from "next/link";
import styles from "../sitio.module.css";

// La portada de Aparta, a la que se llega desde la bienvenida («/»). No lee
// nada de la base ni de la sesión, así que es totalmente estática.
// Entra deslizándose desde la derecha con la animación «nav-forward» que ya
// vive en globals.css; cualquier otra navegación no anima nada.
export default function Inicio() {
  return (
    <ViewTransition enter={{ "nav-forward": "nav-forward", default: "none" }} default="none">
      <main className={styles.pantalla}>
        <header className={styles.encabezado}>
          <span className={styles.marca}>Aparta</span>
        </header>

        <h1 className={styles.titulo}>Aparta: se aparta cuando se paga.</h1>
        <ol className={styles.pasos}>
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

        <div className={styles.acciones}>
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
