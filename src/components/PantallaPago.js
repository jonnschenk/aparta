"use client";

import {
  ViewTransition,
  addTransitionType,
  startTransition,
  useEffect,
  useState,
} from "react";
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

// Al llegar el pago, el boleto se transforma (inspirado en los pases de
// Apple Wallet): el talón se desprende por la línea punteada y aterriza,
// inclinado, sobre la foto de la prenda, que toma el lugar del QR. Lo anima
// el navegador con View Transitions: cada parte lleva un nombre y una clase
// que solo se activa con el tipo "pagado" (las animaciones están al final
// de PantallaPago.module.css). Sin soporte, el cambio es directo.
const AL_PAGAR = (clase) => ({ pagado: clase, default: "none" });

export default function PantallaPago({ prenda, cobro, onPagado, onVolver }) {
  const [restante, setRestante] = useState(() => segundosHasta(cobro.venceEn));
  const [pagado, setPagado] = useState(false);

  const vencido = restante === 0;

  // Cada segundo recalcula cuánto falta. El return limpia el reloj al salir.
  useEffect(() => {
    if (pagado) return;
    const intervalo = setInterval(() => {
      setRestante(segundosHasta(cobro.venceEn));
    }, 1000);
    return () => clearInterval(intervalo);
  }, [cobro.venceEn, pagado]);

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
          // El cambio va dentro de una transición con el tipo "pagado":
          // así se dispara la animación del boleto.
          startTransition(() => {
            addTransitionType("pagado");
            setPagado(true);
            onPagado();
          });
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

  const minutos = Math.ceil(restante / 60);

  // Lo que se anuncia al lector de pantalla cuando cambia el estado.
  let anuncio = "";
  if (pagado) {
    anuncio = `Pago recibido. Apartada. Anticipo de ${pesos(prenda.anticipo)} MXN.`;
  } else if (vencido) {
    anuncio = "Tiempo agotado.";
  }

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
      <span className={styles.etiqueta}>Tienda</span>

      <p className={styles.soloLector} role="status">
        {anuncio}
      </p>

      <section className={`${styles.boleto} ${pagado ? styles.boletoPagado : ""}`}>
        <ViewTransition name="boleto-cuerpo" update={AL_PAGAR("revela")}>
          <div className={styles.cuerpo}>
            {pagado ? (
              <img className={styles.foto} src={prenda.foto} alt={prenda.nombre} />
            ) : (
              <>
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
                      fgColor="#2c363e"
                      bgColor="#ffffff"
                      role="img"
                      aria-label="Código QR de CoDi para pagar el anticipo"
                    />
                  )}
                </div>
              </>
            )}
          </div>
        </ViewTransition>

        <ViewTransition name="boleto-talon" update={AL_PAGAR("desprende")}>
          <div className={styles.talon}>
            {pagado ? (
              <>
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
                  Apartada
                </span>
                <span className={styles.suave}>
                  Anticipo de {pesos(prenda.anticipo)} MXN
                </span>
              </>
            ) : (
              <>
                {/* El reloj cambia cada segundo: se oculta al lector de pantalla
                    para que no lo lea sin parar. En su lugar va un texto oculto
                    con los minutos que quedan. */}
                <span className={styles.tiempo} aria-hidden="true">
                  {formatoReloj(restante)}
                </span>
                {!vencido && (
                  <span className={styles.soloLector}>
                    {minutos === 1
                      ? "Queda 1 minuto para pagar."
                      : `Quedan ${minutos} minutos para pagar.`}
                  </span>
                )}
                <span className={styles.suave}>
                  {vencido ? "Tiempo agotado" : "Esperando tu pago"}
                </span>
              </>
            )}
          </div>
        </ViewTransition>
      </section>

      {pagado ? (
        <ViewTransition enter={AL_PAGAR("aparece")}>
          <div className={styles.final}>
            <h1 className={styles.esTuya}>Es tuya</h1>
            <p className={styles.resto}>
              Los {pesos(prenda.precio - prenda.anticipo)} restantes los acuerdas
              con quien vende.
            </p>
          </div>
        </ViewTransition>
      ) : (
        <ViewTransition exit={AL_PAGAR("se-va")}>
          <p className={styles.ayuda}>
            Abre tu app bancaria, entra a CoDi y escanea el código.
          </p>
        </ViewTransition>
      )}
    </main>
  );
}
