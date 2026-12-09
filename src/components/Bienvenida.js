import LogoDosPuntos from "./LogoDosPuntos";
import styles from "./Bienvenida.module.css";

// Pantalla de bienvenida de dos puntos, arriba de la portada de Aparta.
// Componente de servidor: toda la animación es CSS, sin JavaScript.
const PALABRAS = ["Lo", "complejo:", "simple."];

export default function Bienvenida() {
  return (
    <section className={styles.bienvenida} aria-labelledby="bienvenida-titulo">
      <LogoDosPuntos className={styles.logo} />

      <div className={styles.contenido}>
        <p className={styles.etiqueta}>
          <span className={styles.puntos} aria-hidden="true">
            <span className={styles.puntoLima} />
            <span className={styles.puntoCian} />
          </span>
          <span>
            <span className={styles.nombre}>dos puntos</span> · diseño UX y
            desarrollo
          </span>
        </p>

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
          Aparta es nuestro primer producto: ayuda a quien vende por Instagram a
          apartar una pieza solo cuando el pago llega.
        </p>

        <a href="#aparta" className={styles.boton}>
          Ver Aparta
        </a>
      </div>
    </section>
  );
}
