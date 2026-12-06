"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { pesos } from "../lib/formato";
import styles from "./PantallaPago.module.css";

const CADA_CUANTO_PREGUNTAR_MS = 3000;

function segundosHasta(venceEn) {
  return Math.max(0, Math.ceil((venceEn - Date.now()) / 1000));
}

function formatoReloj(segundos) {
  const minutos = String(Math.floor(segundos / 60)).padStart(2, "0");
  const resto = String(segundos % 60).padStart(2, "0");
  return `${minutos}:${resto}`;
}

export default function PantallaPago({ prenda, cobro, onPagado, onVolver }) {
  const [restante, setRestante] = useState(() => segundosHasta(cobro.venceEn));
  const [pagado, setPagado] = useState(false);

  const vencido = restante === 0;

  // Cada segundo recalcula cuánto falta. El return limpia el reloj al salir.
  useEffect(() => {
    const intervalo = setInterval(() => {
      setRestante(segundosHasta(cobro.venceEn));
    }, 1000);
    return () => clearInterval(intervalo);
  }, [cobro.venceEn]);

  // Mientras espera el pago, pregunta al servidor cada pocos segundos si ya llegó.
  useEffect(() => {
    if (pagado || vencido) return;

    let activo = true;

    async function preguntar() {
      try {
        const respuesta = await fetch(
          `/api/estado?cobroId=${encodeURIComponent(cobro.cobroId)}`,
          { cache: "no-store" }
        );
        const datos = await respuesta.json();
        if (activo && datos.pagado) {
          setPagado(true);
          onPagado();
        }
      } catch {
        // Un fallo de red no importa: se vuelve a preguntar en unos segundos.
      }
    }

    const intervalo = setInterval(preguntar, CADA_CUANTO_PREGUNTAR_MS);
    return () => {
      activo = false;
      clearInterval(intervalo);
    };
  }, [cobro.cobroId, pagado, vencido, onPagado]);

  return (
    <main className={styles.pantalla}>
      <button
        type="button"
        className={styles.volver}
        onClick={onVolver}
        aria-label="Volver a la prenda"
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
      <span className={styles.muestra}>Muestra</span>

      <section className={styles.boleto}>
        <div className={styles.cuerpo}>
          {pagado ? (
            <div className={styles.exito}>
              <svg
                width="64"
                height="64"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                aria-hidden="true"
              >
                <path d="M4 12.5l5 5L20 6.5" />
              </svg>
              <h1 className={styles.monto}>Apartada</h1>
              <p className={styles.concepto}>
                {prenda.nombre}, talla {prenda.talla}. Es tuya.
              </p>
              <p className={styles.resto}>
                El resto, {pesos(prenda.precio - prenda.anticipo)}, lo acuerdas con quien vende.
              </p>
            </div>
          ) : (
            <>
              <h1 className={styles.monto}>{pesos(prenda.anticipo)}</h1>
              <p className={styles.concepto}>
                Anticipo de {prenda.nombre.toLowerCase()}, talla {prenda.talla}
              </p>

              <div
                className={`${styles.qr} ${vencido ? "" : styles.qrListo}`}
                role="img"
                aria-label="Código QR de CoDi para pagar el anticipo"
              >
                {vencido ? (
                  <span className={styles.errorTexto}>
                    Se acabó el tiempo. Vuelve atrás y toca Apartar otra vez.
                  </span>
                ) : (
                  <QRCodeSVG
                    value={cobro.qrString}
                    size={216}
                    level="L"
                    fgColor="#11120d"
                    bgColor="#ffffff"
                  />
                )}
              </div>
            </>
          )}
        </div>

        <div className={styles.talon} role="status">
          {pagado ? (
            <span className={styles.tiempo}>Pago recibido</span>
          ) : (
            <>
              <span className={styles.tiempo}>{formatoReloj(restante)}</span>
              <span className={styles.suave}>
                {vencido ? "Tiempo agotado" : "Esperando tu pago"}
              </span>
            </>
          )}
        </div>
      </section>

      {pagado ? (
        <button type="button" className={styles.ver} onClick={onVolver}>
          Ver la prenda
        </button>
      ) : (
        <p className={styles.ayuda}>
          Abre tu app bancaria, entra a CoDi y escanea el código.
        </p>
      )}
    </main>
  );
}
