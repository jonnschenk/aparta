"use client";

import {
  ViewTransition,
  addTransitionType,
  startTransition,
  useCallback,
  useState,
} from "react";
import TarjetaPrenda from "./TarjetaPrenda";
import PantallaPago from "./PantallaPago";

// Cómo se desliza cada pantalla al entrar y salir. "nav-forward" (hacia el
// pago) va a la izquierda; "nav-back" (de regreso a la prenda), a la derecha.
// Cualquier otro cambio (un aviso, el botón cargando) no anima nada.
// Las animaciones viven en globals.css (::view-transition-…).
const DESLIZAR = {
  enter: { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" },
  exit: { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" },
  default: "none",
};

export default function Aparta({ prenda, tienda = null, logoDosPuntos = false }) {
  const [vista, setVista] = useState("prenda");
  const [cobro, setCobro] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  const [ocupada, setOcupada] = useState(false);
  const [pagada, setPagada] = useState(false);
  // La entrada escalonada de la tarjeta solo se ve la primera vez; al volver
  // del pago, la tarjeta regresa deslizándose.
  const [yaSalio, setYaSalio] = useState(false);

  // useCallback mantiene la misma función entre renders; así el reloj que
  // pregunta por el pago no se reinicia sin necesidad.
  const alPagar = useCallback(() => setPagada(true), []);

  // Cambiar de pantalla dentro de una transición con su tipo: así React le
  // pide al navegador que anime el cambio (View Transitions).
  function irAPago(nuevoCobro) {
    startTransition(() => {
      addTransitionType("nav-forward");
      if (nuevoCobro) setCobro(nuevoCobro);
      setYaSalio(true);
      setVista("pago");
    });
  }

  function volverAPrenda() {
    startTransition(() => {
      addTransitionType("nav-back");
      setVista("prenda");
    });
  }

  async function apartar() {
    // Si ya tienes un cobro vigente, vuelves a verlo en lugar de pedir otro.
    if (cobro && cobro.venceEn > Date.now()) {
      irAPago();
      return;
    }

    setCargando(true);
    setMensaje("");

    try {
      const respuesta = await fetch("/api/apartar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prendaId: prenda.id }),
      });
      const datos = await respuesta.json().catch(() => null);

      // Demasiados intentos seguidos: no es que la prenda esté ocupada,
      // así que no la marcamos como ocupada.
      if (respuesta.status === 429) {
        setMensaje("Hiciste muchos intentos seguidos. Espera unos minutos y vuelve a intentar.");
        return;
      }
      if (respuesta.status === 409) {
        setOcupada(true);
        setMensaje("Alguien más la está apartando. Prueba de nuevo en unos minutos.");
        return;
      }
      if (!respuesta.ok || !datos?.qrString || !datos?.cobroId) {
        throw new Error("No se pudo crear el cobro");
      }

      // Guardamos cuándo vence usando los segundos que calculó el servidor,
      // así no dependemos de que el reloj de tu teléfono esté bien.
      irAPago({
        cobroId: datos.cobroId,
        qrString: datos.qrString,
        venceEn: Date.now() + datos.segundosRestantes * 1000,
      });
    } catch {
      setMensaje("No pude generar el cobro. Intenta otra vez.");
    } finally {
      setCargando(false);
    }
  }

  if (vista === "pago" && cobro) {
    return (
      <ViewTransition key="pago" {...DESLIZAR}>
        <PantallaPago
          prenda={prenda}
          cobro={cobro}
          onPagado={alPagar}
          onVolver={volverAPrenda}
        />
      </ViewTransition>
    );
  }

  let prendaVisible = prenda;
  if (pagada) {
    prendaVisible = { ...prenda, estado: "apartada" };
  } else if (ocupada) {
    prendaVisible = { ...prenda, estado: "bloqueada" };
  }

  return (
    <ViewTransition key="prenda" {...DESLIZAR}>
      <TarjetaPrenda
        prenda={prendaVisible}
        tienda={tienda}
        logoDosPuntos={logoDosPuntos}
        onApartar={apartar}
        cargando={cargando}
        mensaje={mensaje}
        animarEntrada={!yaSalio}
      />
    </ViewTransition>
  );
}
