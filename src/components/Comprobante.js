"use client";

import { useEffect, useState } from "react";
import { pesos } from "../lib/formato";
import { fechaYHora } from "../lib/comprobante";
import styles from "./PantallaPago.module.css";

// El comprobante que recibe quien compra al pagar: el código de entrega en
// grande y los datos del pago. Todo sale de la base (/api/estado), nunca
// de lo que escribió el navegador. Lo usan la pantalla de pago (al llegar
// el pago) y la del comprobante guardado (al volver a abrir la liga).
export default function Comprobante({ comprobante, prenda }) {
  const [copiado, setCopiado] = useState(false);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    if (!copiado) return;
    const reloj = setTimeout(() => setCopiado(false), 2500);
    return () => clearTimeout(reloj);
  }, [copiado]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(comprobante.codigo);
      setFallo(false);
      setCopiado(true);
    } catch {
      setFallo(true);
    }
  }

  const { codigo, monto, folio, pagadoEn } = comprobante;
  const fecha = fechaYHora(pagadoEn);
  // «A B C 7»: separadas, el lector de pantalla dice cada letra en lugar
  // de intentar leer una palabra.
  const letras = codigo ? codigo.split("").join(" ") : "";

  return (
    <section className={styles.comprobante} aria-labelledby="comprobante-titulo">
      <h2 id="comprobante-titulo" className={styles.tituloComprobante}>
        Comprobante
      </h2>

      {codigo && (
        <div className={styles.cajaCodigo}>
          <p className={styles.etiquetaCodigo}>Código de entrega</p>
          <p className={styles.codigo}>
            <span aria-hidden="true">{codigo}</span>
            <span className={styles.soloLector}>{letras}</span>
          </p>
          <button type="button" className={styles.botonOtraVez} onClick={copiar}>
            {copiado ? "Copiado" : "Copiar código"}
          </button>
          <span className={styles.soloLector} role="status">
            {copiado ? "Código copiado" : fallo ? "No pude copiar el código" : ""}
          </span>
          <p className={styles.instruccion}>
            Muéstrale este código a quien vende cuando te entregue la prenda.
            Guárdalo o tómale captura.
          </p>
        </div>
      )}

      <dl className={styles.datosComprobante}>
        <div>
          <dt>Prenda</dt>
          <dd>{prenda.nombre}</dd>
        </div>
        <div>
          <dt>Talla</dt>
          <dd>{prenda.talla}</dd>
        </div>
        <div>
          <dt>Monto pagado</dt>
          <dd>{pesos(monto)} MXN</dd>
        </div>
        {fecha && (
          <div>
            <dt>Fecha y hora</dt>
            <dd>{fecha}</dd>
          </div>
        )}
        {folio && (
          <div>
            <dt>Folio</dt>
            <dd className={styles.folio}>{folio}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
