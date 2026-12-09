"use client";

import { useEffect, useRef, useState } from "react";
import { pesos } from "../lib/formato";
import styles from "./PantallaPago.module.css";

// Quita espacios y guiones: "55 1234-5678" -> "5512345678".
function soloDigitos(texto) {
  return texto.replace(/[\s-]/g, "");
}

// El estado de la notificación vive en PantallaPago (con este hook) y no en
// el formulario: así, si el formulario cambia de lugar en la pantalla (QR
// arriba o abajo), no se pierde lo que ya escribiste ni el «Listo».
// estado: "inicio" | "enviando" | "enviado" | "error"
export function useNotificarCobro(cobroId) {
  const [telefono, setTelefono] = useState("");
  const [estado, setEstado] = useState("inicio");
  const [mensaje, setMensaje] = useState("");

  async function enviar() {
    const numero = soloDigitos(telefono);
    if (!/^\d{10}$/.test(numero)) {
      setEstado("error");
      setMensaje("Escribe tu número de celular a 10 dígitos.");
      return;
    }

    setEstado("enviando");
    setMensaje("");
    try {
      const respuesta = await fetch("/api/notificar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cobroId, telefono: numero }),
      });
      const datos = await respuesta.json().catch(() => null);
      if (respuesta.ok && datos?.enviado) {
        setEstado("enviado");
        return;
      }
      setEstado("error");
      setMensaje(datos?.error ?? "No pude mandar el cobro. Intenta otra vez o escanea el QR.");
    } catch {
      setEstado("error");
      setMensaje("No pude mandar el cobro. Revisa tu conexión e intenta otra vez.");
    }
  }

  // «Mandar otra vez»: regresa al formulario con el número ya escrito (por
  // si estaba mal). El límite lo pone el servidor.
  function otraVez() {
    setEstado("inicio");
    setMensaje("");
  }

  return { telefono, setTelefono, estado, mensaje, enviar, otraVez };
}

// El formulario dentro del boleto. alternativa = true cuando va debajo del
// QR (en computadora): lleva una línea punteada que lo separa.
export default function NotificarCobro({ notificar, anticipo, alternativa = false }) {
  const { telefono, setTelefono, estado, mensaje, enviar, otraVez } = notificar;
  const campo = useRef(null);
  const listo = useRef(null);
  const anterior = useRef(estado);

  // Foco: al quedar enviado, al mensaje de «Listo»; al volver al formulario
  // o si hubo un error, al campo del número.
  useEffect(() => {
    const antes = anterior.current;
    anterior.current = estado;
    if (antes === estado) return;
    if (estado === "enviado") listo.current?.focus();
    else if (estado === "error" || (estado === "inicio" && antes === "enviado")) {
      campo.current?.focus();
    }
  }, [estado]);

  const clase = `${styles.notificar} ${alternativa ? styles.notificarAlterna : ""}`;

  if (estado === "enviado") {
    return (
      <div className={clase}>
        <p ref={listo} tabIndex={-1} className={styles.notificarListo} role="status">
          Listo. Abre tu app del banco y acepta el cobro de {pesos(anticipo)}.
        </p>
        <button type="button" className={styles.botonOtraVez} onClick={otraVez}>
          Mandar otra vez
        </button>
      </div>
    );
  }

  const enviando = estado === "enviando";
  const hayError = estado === "error" && mensaje;

  function alEnviar(evento) {
    evento.preventDefault();
    if (!enviando) enviar();
  }

  return (
    <form className={clase} onSubmit={alEnviar} noValidate>
      <p className={styles.notificarTexto}>
        ¿Estás en tu celular? Te mandamos el cobro a tu app del banco.
      </p>
      <label className={styles.etiquetaCampo} htmlFor="telefono-cobro">
        Tu número de celular
      </label>
      <input
        ref={campo}
        id="telefono-cobro"
        className={styles.campo}
        type="tel"
        name="telefono"
        inputMode="numeric"
        autoComplete="tel-national"
        maxLength={14}
        value={telefono}
        onChange={(e) => setTelefono(e.target.value)}
        aria-invalid={hayError ? true : undefined}
        aria-describedby={hayError ? "ayuda-telefono error-telefono" : "ayuda-telefono"}
      />
      <span id="ayuda-telefono" className={styles.ayudaCampo}>
        10 dígitos. Te llega como notificación de CoDi.
      </span>
      {hayError && (
        <p id="error-telefono" className={styles.mensaje} role="alert">
          {mensaje}
        </p>
      )}
      <button
        type="submit"
        className={styles.botonNotificar}
        disabled={enviando}
        aria-busy={enviando}
      >
        {enviando ? "Mandando…" : "Mandarme el cobro"}
      </button>
    </form>
  );
}
