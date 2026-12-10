import { pesos } from "../lib/formato";
import Comprobante from "./Comprobante";
import FondoPagina from "./FondoPagina";
import styles from "./PantallaPago.module.css";

// Lo que ve quien ya pagó cuando vuelve a abrir la liga en el mismo
// navegador: el mismo boleto ya pagado de la pantalla de pago (la foto con
// el talón encima) y debajo su comprobante, leído de localStorage. Sin
// animación de pago: el pago ya había llegado. La flecha lleva a la
// tarjeta de la prenda.
export default function PantallaComprobante({ prenda, comprobante, onVolver }) {
  const completo = comprobante.tipo === "completo";

  return (
    <main id="contenido" tabIndex={-1} className={styles.pantalla}>
      <FondoPagina color="#eef1f2" />
      <button
        type="button"
        className={styles.volver}
        onClick={onVolver}
        aria-label="Ver la prenda"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          aria-hidden="true"
        >
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <span className={styles.etiqueta}>Tienda</span>

      <section className={styles.boletoPagado}>
        <div className={styles.cuerpo}>
          <img className={styles.foto} src={prenda.foto} alt={prenda.nombre} />
        </div>
        <div className={styles.talon}>
          <span className={styles.apartada}>
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 12.5l5 5L20 6.5" />
            </svg>
            {completo ? "Pagada" : "Apartada"}
          </span>
          <span className={styles.suave}>
            {completo ? "Pago" : "Anticipo"} de {pesos(comprobante.monto)} MXN
          </span>
        </div>
      </section>

      <div className={styles.final}>
        <h1 className={styles.esTuya}>Es tuya</h1>
        {!completo && (
          <p className={styles.resto}>
            Los {pesos(Math.max(0, prenda.precio - comprobante.monto))} restantes
            los acuerdas con quien vende.
          </p>
        )}
        <Comprobante comprobante={comprobante} prenda={prenda} />
      </div>
    </main>
  );
}
