import EnlacePantalla from "./EnlacePantalla";
import LogoDosPuntos from "./LogoDosPuntos";
import styles from "./Bienvenida.module.css";
import FondoPagina from "./FondoPagina";

// Pantalla de bienvenida de dos puntos (el logo ya dice el nombre, así que
// la etiqueta solo dice a qué se dedica): ocupa toda la pantalla, sin scroll,
// como el arranque de una app. «Probar Aparta» cambia a /inicio con
// EnlacePantalla: primero se va esta pantalla y después entra la portada.
// Componente de servidor: la animación de entrada es solo CSS.
const PALABRAS = ["Lo", "complejo:", "simple."];

export default function Bienvenida() {
  return (
    <main
      id="contenido"
      tabIndex={-1}
      className={styles.bienvenida}
      aria-labelledby="bienvenida-titulo"
    >
      <FondoPagina color="#eef1f2" />
      <LogoDosPuntos className={styles.logo} />

      <div className={styles.contenido}>
        <p className={styles.etiqueta}>Diseño UX y desarrollo</p>

        <h1 id="bienvenida-titulo" className={styles.titulo}>
          {PALABRAS.map((palabra, i) => (
            <span key={palabra}>
              <span className={styles.palabra} style={{ "--i": i }}>
                {palabra}
              </span>
              {i < PALABRAS.length - 1 ? " " : null}
            </span>
          ))}
        </h1>

        <p className={styles.frase}>
          Aparta es nuestro primer producto: ayuda a quien vende por
          Instagram a apartar una pieza solo cuando el pago llega.
        </p>
      </div>

      <EnlacePantalla
        href="/inicio"
        className={styles.boton}
      >
        Probar Aparta
      </EnlacePantalla>
    </main>
  );
}
