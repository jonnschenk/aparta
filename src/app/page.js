import Link from "next/link";
import Bienvenida from "@/components/Bienvenida";
import styles from "./sitio.module.css";

// El inicio de Aparta. No lee nada de la base ni de la sesión, así que es
// totalmente estático: se arma una vez al compilar y carga al instante.
// Arriba va la bienvenida de dos puntos; su botón baja a #aparta.
export default function Inicio() {
  return (
    <>
      <Bienvenida />

      <main id="aparta" className={styles.pantalla}>
        <header className={styles.encabezado}>
          <span className={styles.marca}>Aparta</span>
        </header>

        <h2 className={styles.titulo}>Aparta: se aparta cuando se paga.</h2>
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
    </>
  );
}
