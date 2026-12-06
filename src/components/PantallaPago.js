"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { pesos } from "../lib/formato";
import styles from "./PantallaPago.module.css";

function segundosHasta(venceEn) {
  return Math.max(0, Math.ceil((venceEn - Date.now()) / 1000));
}

function formatoReloj(segundos) {
  const minutos = String(Math.floor(segundos / 60)).padStart(2, "0");
  const resto = String(segundos % 60).padStart(2, "0");
  return `${minutos}:${resto}`;
}

export default function PantallaPago({ prenda, cobro, onVolver }) {
  const [restante, setRestante] = useState(() => segundosHasta(cobro.venceEn));

  // Cada segundo recalcula cuánto falta. El return limpia el reloj al salir.
  useEffect(() => {
    const intervalo = setInterval(() => {
      setRestante(segundosHasta(cobro.venceEn));
    }, 1000);
    return () => clearInterval(intervalo);
  }, [cobro.venceEn]);

  const vencido = restante === 0;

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
          <h1 className={styles.monto}>{pesos(prenda.anticipo)}</h1>
          <p className={styles.concepto}>
            Anticipo de {prenda.nombre.toLowerCase()}, talla {prenda.talla}
          </p>

          {/* role="img" va en el QR mismo: si envolviera al div, el lector de
              pantalla no leería el aviso de "Se acabó el tiempo". */}
          <div className={`${styles.qr} ${vencido ? "" : styles.qrListo}`}>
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
                role="img"
                aria-label="Código QR de CoDi para pagar el anticipo"
              />
            )}
          </div>
        </div>

        <div className={styles.talon}>
          {/* El reloj cambia cada segundo: se oculta al lector de pantalla
              para que no lo lea sin parar. En su lugar va un texto oculto
              con los minutos que quedan. */}
          <span className={styles.tiempo} aria-hidden="true">
            {formatoReloj(restante)}
          </span>
          {!vencido && (
            <span className={styles.soloLector}>
              {Math.ceil(restante / 60) === 1
                ? "Queda 1 minuto para pagar."
                : `Quedan ${Math.ceil(restante / 60)} minutos para pagar.`}
            </span>
          )}
          <span className={styles.suave} role="status">
            {vencido ? "Tiempo agotado" : "Esperando tu pago"}
          </span>
        </div>
      </section>

      <p className={styles.ayuda}>
        Abre tu app bancaria, entra a CoDi y escanea el código.
      </p>
    </main>
  );
}
