import { pesos } from "../lib/formato";
import LogoDosPuntos from "./LogoDosPuntos";
import styles from "./TarjetaPrenda.module.css";

// Atajo para la tienda de demostración: si la tienda se llama «dos puntos»
// (sin importar mayúsculas), se muestra su logotipo en lugar del texto.
function esDosPuntos(tienda) {
  return tienda?.nombre?.trim().toLowerCase() === "dos puntos";
}

export default function TarjetaPrenda({
  prenda,
  tienda = null,
  onApartar,
  cargando,
  mensaje,
  animarEntrada = false,
}) {
  // Solo una prenda apartada (ya pagada) desactiva el botón. Si está
  // bloqueada, el bloqueo vence solo: dejamos intentar y el servidor decide.
  const apartada = prenda.estado === "apartada";
  const avisoBloqueo =
    prenda.estado === "bloqueada"
      ? "Alguien la está apartando. Puedes intentar en unos minutos."
      : "";

  let textoBoton = `Apartar con ${pesos(prenda.anticipo)}`;
  if (apartada) {
    textoBoton = "Apartada";
  }

  const aviso = mensaje || avisoBloqueo;

  return (
    <main
      className={`${styles.pantalla} ${animarEntrada ? styles.entrada : ""}`}
    >
      <header className={styles.encabezado}>
        {esDosPuntos(tienda) ? (
          <LogoDosPuntos className={styles.logo} />
        ) : (
          // Mismo alto que el logo (40px) para que la foto no se mueva.
          <div className={styles.tienda}>
            <p className={styles.nombreTienda}>{tienda?.nombre || "Tienda"}</p>
            {tienda?.instagram && (
              <p className={styles.instagram}>@{tienda.instagram}</p>
            )}
          </div>
        )}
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
          aria-busy={cargando}
        >
          {cargando ? (
            <>
              {/* Mientras se genera el cobro: los dos puntos de la marca
                  laten. El texto lo lee el lector de pantalla; se ve solo
                  si la persona pidió reducir el movimiento. */}
              <span className={styles.puntos} aria-hidden="true">
                <span />
                <span />
              </span>
              <span className={styles.textoEspera}>Generando tu cobro…</span>
            </>
          ) : (
            textoBoton
          )}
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
