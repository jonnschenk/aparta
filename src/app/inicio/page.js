import EnlacePantalla from "../../components/EnlacePantalla";
import styles from "../sitio.module.css";
import inicio from "./inicio.module.css";
import FondoPagina from "../../components/FondoPagina";

// La portada de Aparta, a la que se llega desde la bienvenida («/»). No lee
// nada de la base ni de la sesión, así que es totalmente estática.
// Cada enlace cambia de pantalla con EnlacePantalla: la pantalla actual se
// va y después entra la nueva, deslizándose según hacia dónde vaya.
export default function Inicio() {
  return (
    <main id="contenido" tabIndex={-1} className={`${styles.pantalla} ${inicio.portada}`}>
      <FondoPagina color="#eef1f2" />
      <header className={styles.encabezado}>
        {/* Flecha y «Aparta» son un solo enlace: tocar cualquiera de los
            dos regresa a la bienvenida. */}
        <EnlacePantalla
          direccion="atras"
          href="/"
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
        </EnlacePantalla>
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
        <EnlacePantalla href="/vender" className={styles.boton}>
          Soy vendedor
        </EnlacePantalla>
        <EnlacePantalla
          href="/p/camiseta-negra"
          className={styles.liga}
        >
          Ver prenda de ejemplo
        </EnlacePantalla>
      </div>
    </main>
  );
}
