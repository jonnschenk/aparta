"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import styles from "./PantallaPago.module.css";

export default function PantallaPago({ prenda, onVolver }) {
  // estado: "cargando" | "listo" | "error"
  const [estado, setEstado] = useState("cargando");
  const [qr, setQr] = useState("");

  useEffect(() => {
    const aviso = new AbortController();

    async function crearCobro() {
      try {
        const respuesta = await fetch("/api/cobros", {
          method: "POST",
          signal: aviso.signal,
        });
        if (!respuesta.ok) throw new Error("Cobro rechazado");
        const datos = await respuesta.json();
        setQr(datos.qrString);
        setEstado("listo");
      } catch (error) {
        if (error.name === "AbortError") return;
        setEstado("error");
      }
    }

    crearCobro();

    return () => aviso.abort();
  }, []);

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
          <h1 className={styles.monto}>${prenda.anticipo}</h1>
          <p className={styles.concepto}>
            Anticipo de {prenda.nombre.toLowerCase()}, talla {prenda.talla}
          </p>

          <div
            className={`${styles.qr} ${estado === "listo" ? styles.qrListo : ""}`}
            role="img"
            aria-label="Código QR de CoDi para pagar el anticipo"
          >
            {estado === "cargando" && "Generando tu cobro…"}
            {estado === "error" && (
              <span className={styles.errorTexto}>
                No pude generar el cobro. Vuelve atrás y toca Apartar otra vez.
              </span>
            )}
            {estado === "listo" && (
              <QRCodeSVG
                value={qr}
                size={216}
                level="L"
                fgColor="#11120d"
                bgColor="#ffffff"
              />
            )}
          </div>
        </div>

        <div className={styles.talon} role="status">
          <span className={styles.tiempo}>10 min</span>
          <span className={styles.suave}>
            {estado === "listo" ? "Esperando tu pago" : "Preparando…"}
          </span>
        </div>
      </section>

      <p className={styles.ayuda}>
        Abre tu app bancaria, entra a CoDi y escanea el código.
      </p>
    </main>
  );
}
