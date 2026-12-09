import { ViewTransition } from "react";
import Link from "next/link";
import LogoDosPuntos from "./LogoDosPuntos";
import styles from "./Bienvenida.module.css";

// Pantalla de bienvenida de dos puntos: ocupa toda la pantalla, sin scroll,
// como el arranque de una app. «Probar Aparta» cambia a /inicio con el
// deslizamiento «nav-forward» que ya vive en globals.css (sin tocarlo).
// Componente de servidor: la animación de entrada es solo CSS.
const PALABRAS = ["Lo", "complejo:", "simple."];

export default function Bienvenida() {
  return (
    <ViewTransition exit={{ "nav-forward": "nav-forward", default: "none" }} default="none">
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
            Aparta es nuestro primer producto: ayuda a quien vende por
            Instagram a apartar una pieza solo cuando el pago llega.
          </p>
        </div>

        <Link
          href="/inicio"
          transitionTypes={["nav-forward"]}
          className={styles.boton}
        >
          Probar Aparta
        </Link>
      </section>
    </ViewTransition>
  );
}
