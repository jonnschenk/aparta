"use client";

import {
  ViewTransition,
  addTransitionType,
  startTransition,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { QRCodeSVG } from "qrcode.react";
import { pesos } from "../lib/formato";
import NotificarCobro, { useNotificarCobro } from "./NotificarCobro";
import Comprobante from "./Comprobante";
import FondoPagina from "./FondoPagina";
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

// ¿Celular o pantalla táctil? Ahí el QR no sirve (no puedes escanear tu
// propia pantalla), así que primero se ofrece la notificación push.
// useSyncExternalStore escucha la consulta de CSS y avisa si cambia (por
// ejemplo, si giras el teléfono o haces angosta la ventana).
const CONSULTA_MOVIL = "(pointer: coarse), (max-width: 600px)";

function suscribirMovil(avisar) {
  const consulta = window.matchMedia(CONSULTA_MOVIL);
  consulta.addEventListener("change", avisar);
  return () => consulta.removeEventListener("change", avisar);
}
const esMovilAhora = () => window.matchMedia(CONSULTA_MOVIL).matches;
const esMovilEnServidor = () => false;

// Al llegar el pago, el boleto se transforma (inspirado en los pases de
// Apple Wallet): el talón se desprende por la línea punteada y aterriza,
// inclinado, sobre la foto de la prenda, que toma el lugar del QR. Lo anima
// el navegador con View Transitions: cada parte lleva un nombre y una clase
// que solo se activa con el tipo "pagado" (las animaciones están en
// globals.css). Sin soporte, el cambio es directo.
const AL_PAGAR = (clase) => ({ pagado: clase, default: "none" });

export default function PantallaPago({ prenda, cobro, onPagado, onVolver }) {
  const [restante, setRestante] = useState(() => segundosHasta(cobro.venceEn));
  const [pagado, setPagado] = useState(false);
  // Los datos del comprobante, tal como los da el servidor al confirmar el pago.
  const [comprobante, setComprobante] = useState(null);
  const movil = useSyncExternalStore(suscribirMovil, esMovilAhora, esMovilEnServidor);
  // En celular el QR está escondido hasta que se pide.
  const [quiereQr, setQuiereQr] = useState(false);
  const notificar = useNotificarCobro(cobro.cobroId);
  const cajaQr = useRef(null);

  const vencido = restante === 0;
  const qrPrimero = !movil || quiereQr;
  // Tipo y monto del cobro, como los regresó /api/apartar (de la base).
  const completo = cobro.tipo === "completo";
  const monto = cobro.monto;
  const nombreEstado = completo ? "Pagada" : "Apartada";
  const queSePaga = completo ? "Pago" : "Anticipo";

  // Al tocar «Prefiero escanear un QR», el foco pasa al QR (el botón ya no
  // existe y, sin esto, el foco se perdería).
  function mostrarQr() {
    setQuiereQr(true);
  }
  useEffect(() => {
    if (quiereQr) cajaQr.current?.focus();
  }, [quiereQr]);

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
          const nuevo = {
            tipo: datos.tipo,
            monto: datos.monto,
            codigo: datos.codigo,
            folio: datos.folio,
            pagadoEn: datos.pagadoEn,
            huella: datos.huella,
          };
          // El cambio va dentro de una transición con el tipo "pagado":
          // así se dispara la animación del boleto.
          startTransition(() => {
            addTransitionType("pagado");
            setPagado(true);
            setComprobante(nuevo);
            onPagado(nuevo);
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
    const montoPagado = comprobante?.monto ?? monto;
    anuncio = `Pago recibido. ${nombreEstado}. ${queSePaga} de ${pesos(montoPagado)} MXN.`;
    if (comprobante?.codigo) {
      anuncio += ` Tu código de entrega es ${comprobante.codigo.split("").join(" ")}.`;
    }
  } else if (vencido) {
    anuncio = "Tiempo agotado.";
  }

  return (
    <main id="contenido" tabIndex={-1} className={styles.pantalla}>
      <FondoPagina color="#eef1f2" />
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

      <section className={pagado ? styles.boletoPagado : undefined}>
        <ViewTransition name="boleto-cuerpo" update={AL_PAGAR("revela")}>
          <div className={styles.cuerpo}>
            {pagado ? (
              <img className={styles.foto} src={prenda.foto} alt={prenda.nombre} />
            ) : (
              <>
                <h1 className={styles.monto}>{pesos(monto)}</h1>
                <p className={styles.concepto}>
                  {queSePaga} de {prenda.nombre.toLowerCase()}, talla {prenda.talla}
                </p>

                {vencido ? (
                  <div className={styles.qr}>
                    <span className={styles.errorTexto}>
                      Se acabó el tiempo. Vuelve atrás y toca Apartar otra vez.
                    </span>
                  </div>
                ) : qrPrimero ? (
                  <>
                    {/* role="img" va en el QR mismo. tabIndex={-1} deja
                        mover el foco aquí al pedir el QR desde el celular. */}
                    <div
                      ref={cajaQr}
                      tabIndex={-1}
                      className={`${styles.qr} ${styles.qrListo}`}
                    >
                      <QRCodeSVG
                        value={cobro.qrString}
                        size={216}
                        level="L"
                        fgColor="#2c363e"
                        bgColor="#ffffff"
                        role="img"
                        aria-label={
                          completo
                            ? "Código QR de CoDi para pagar la prenda"
                            : "Código QR de CoDi para pagar el anticipo"
                        }
                      />
                    </div>
                    <NotificarCobro
                      notificar={notificar}
                      monto={monto}
                      alternativa
                    />
                  </>
                ) : (
                  <>
                    <NotificarCobro notificar={notificar} monto={monto} />
                    <button
                      type="button"
                      className={styles.verQr}
                      onClick={mostrarQr}
                    >
                      Prefiero escanear un QR
                    </button>
                  </>
                )}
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
                  {nombreEstado}
                </span>
                <span className={styles.suave}>
                  {queSePaga} de {pesos(comprobante?.monto ?? monto)} MXN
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
            {/* El resto por pagar solo existe con anticipo. */}
            {!completo && (
              <p className={styles.resto}>
                Los {pesos(Math.max(0, prenda.precio - (comprobante?.monto ?? monto)))}{" "}
                restantes los acuerdas con quien vende.
              </p>
            )}
            {comprobante && <Comprobante comprobante={comprobante} prenda={prenda} />}
          </div>
        </ViewTransition>
      ) : (
        <ViewTransition exit={AL_PAGAR("se-va")}>
          <p className={styles.ayuda}>
            {qrPrimero
              ? "Abre tu app bancaria, entra a CoDi y escanea el código."
              : "El cobro te llega como notificación de CoDi en tu app bancaria."}
          </p>
        </ViewTransition>
      )}
    </main>
  );
}
