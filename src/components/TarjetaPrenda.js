import { pesos } from "../lib/formato";
import { permiteTipo } from "../lib/prendas";
import LogoDosPuntos from "./LogoDosPuntos";
import FondoPagina from "./FondoPagina";
import RegresarPrenda from "./RegresarPrenda";
import styles from "./TarjetaPrenda.module.css";

export default function TarjetaPrenda({
  prenda,
  tienda = null,
  // true solo si la prenda es de la cuenta demo (lo decide el servidor).
  logoDosPuntos = false,
  // Se llama con "anticipo" o "completo".
  onApartar,
  // null, o el tipo cuyo cobro se está generando.
  cargando = null,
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

  // Qué botones lleva, según cómo deja pagar el vendedor (modo_pago).
  const conAnticipo = permiteTipo(prenda.modoPago, "anticipo");
  const conCompleto = permiteTipo(prenda.modoPago, "completo");
  const ocupado = Boolean(cargando) || apartada;

  // Mientras se genera el cobro: los dos puntos de la marca laten. El
  // texto lo lee el lector de pantalla; se ve solo si la persona pidió
  // reducir el movimiento.
  function contenido(tipo, texto) {
    if (cargando !== tipo) return texto;
    return (
      <>
        <span className={styles.puntos} aria-hidden="true">
          <span />
          <span />
        </span>
        <span className={styles.textoEspera}>Generando tu cobro…</span>
      </>
    );
  }

  const aviso = mensaje || avisoBloqueo;

  return (
    <main
      id="contenido"
      tabIndex={-1}
      data-entrada-propia=""
      className={`${styles.pantalla} ${animarEntrada ? styles.entrada : ""}`}
    >
      <FondoPagina color="#ffffff" />
      <header className={styles.encabezado}>
        {logoDosPuntos ? (
          <LogoDosPuntos className={styles.logo} />
        ) : (
          // Mismo alto que el logo (40px) para que la foto no se mueva.
          <div className={styles.tienda}>
            <p className={styles.nombreTienda}>{tienda?.nombre || "Aparta"}</p>
            {tienda?.instagram && (
              <p className={styles.instagram}>@{tienda.instagram}</p>
            )}
          </div>
        )}
        <span className={styles.etiqueta}>Tienda</span>
        {/* Flecha de regresar, en su fila debajo del logo: en la prenda de
            ejemplo, a la portada; si se llegó desde otra pantalla de
            Aparta, a esa. */}
        <RegresarPrenda
          porDefecto={logoDosPuntos ? "/inicio" : null}
          className={styles.regresar}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M12.5 4.5 7 10l5.5 5.5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </RegresarPrenda>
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
        {apartada ? (
          <button type="button" className={styles.boton} disabled>
            Apartada
          </button>
        ) : (
          <>
            {/* «Apartar» es el principal (lima). Si también se puede pagar
                completo, ese va debajo como secundario; si es la única
                forma, es el principal. */}
            {conAnticipo && (
              <button
                type="button"
                className={styles.boton}
                onClick={() => onApartar("anticipo")}
                disabled={ocupado}
                aria-busy={cargando === "anticipo"}
              >
                {contenido("anticipo", `Apartar con ${pesos(prenda.anticipo)}`)}
              </button>
            )}
            {conCompleto && (
              <button
                type="button"
                className={conAnticipo ? styles.botonSecundario : styles.boton}
                onClick={() => onApartar("completo")}
                disabled={ocupado}
                aria-busy={cargando === "completo"}
              >
                {contenido("completo", `Pagar completo ${pesos(prenda.precio)}`)}
              </button>
            )}
          </>
        )}
        {aviso && (
          <p className={styles.mensaje} role="alert">
            {aviso}
          </p>
        )}
        {/* El resto solo existe con anticipo. */}
        {conAnticipo && (
          <p className={styles.nota}>
            {conCompleto
              ? "Con anticipo, el resto se acuerda con quien vende."
              : "El resto se acuerda con quien vende."}
          </p>
        )}
      </section>
    </main>
  );
}
