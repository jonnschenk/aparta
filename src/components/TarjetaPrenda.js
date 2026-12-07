import { pesos } from "../lib/formato";
import LogoDosPuntos from "./LogoDosPuntos";
import styles from "./TarjetaPrenda.module.css";

export default function TarjetaPrenda({ prenda, onApartar, cargando, mensaje }) {
  // Solo una prenda apartada (ya pagada) desactiva el botón. Si está
  // bloqueada, el bloqueo vence solo: dejamos intentar y el servidor decide.
  const apartada = prenda.estado === "apartada";
  const avisoBloqueo =
    prenda.estado === "bloqueada"
      ? "Alguien la está apartando. Puedes intentar en unos minutos."
      : "";

  let textoBoton = `Apartar con ${pesos(prenda.anticipo)}`;
  if (cargando) {
    textoBoton = "Generando tu cobro…";
  } else if (apartada) {
    textoBoton = "Apartada";
  }

  const aviso = mensaje || avisoBloqueo;

  return (
    <main className={styles.pantalla}>
      <header className={styles.encabezado}>
        <LogoDosPuntos className={styles.logo} />
        <span className={styles.etiqueta}>Tienda</span>
      </header>

      {/* zonaFoto toma el espacio que sobra; el marco 3:4 cabe dentro. */}
      <div className={styles.zonaFoto}>
        <div className={styles.marco}>
          <img className={styles.foto} src={prenda.foto} alt={prenda.nombre} />
        </div>
      </div>

      <section className={styles.detalle}>
        <div className={styles.fila}>
          <h1 className={styles.titulo}>{prenda.nombre}</h1>
          <span className={styles.titulo}>{pesos(prenda.precio)}</span>
        </div>
        <div className={`${styles.fila} ${styles.talla}`}>
          <span>Talla {prenda.talla}</span>
          <span>MXN</span>
        </div>
        <button
          type="button"
          className={styles.boton}
          onClick={onApartar}
          disabled={cargando || apartada}
        >
          {textoBoton}
        </button>
        {aviso && (
          <p className={styles.mensaje} role="alert">
            {aviso}
          </p>
        )}
        <p className={styles.nota}>El resto se acuerda con quien vende.</p>
      </section>
    </main>
  );
}
