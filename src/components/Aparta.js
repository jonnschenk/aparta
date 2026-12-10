"use client";

import {
  ViewTransition,
  addTransitionType,
  startTransition,
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import TarjetaPrenda from "./TarjetaPrenda";
import PantallaPago from "./PantallaPago";
import PantallaComprobante from "./PantallaComprobante";
import {
  guardarComprobante,
  interpretarComprobante,
  leerComprobanteGuardado,
  suscribirComprobante,
} from "../lib/comprobante";

// En el servidor no hay localStorage: ahí nunca hay comprobante guardado.
const sinComprobanteEnServidor = () => null;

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
  // null o el tipo que se está generando ("anticipo" o "completo"): así
  // solo el botón que tocaste dice «Generando tu cobro…».
  const [cargando, setCargando] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const [ocupada, setOcupada] = useState(false);
  const [pagada, setPagada] = useState(false);
  // La entrada escalonada de la tarjeta solo se ve la primera vez; al volver
  // del pago, la tarjeta regresa deslizándose.
  const [yaSalio, setYaSalio] = useState(false);
  // true cuando la persona pidió ver la tarjeta en lugar de su comprobante.
  const [verPrenda, setVerPrenda] = useState(false);

  // El comprobante guardado en ESTE navegador para esta prenda.
  // useSyncExternalStore lee localStorage solo en el navegador (en el
  // servidor da null), así el HTML del servidor y el primer dibujo del
  // navegador coinciden y no hay error de hidratación.
  const guardado = useSyncExternalStore(
    suscribirComprobante,
    () => leerComprobanteGuardado(prenda.id),
    sinComprobanteEnServidor
  );
  // Solo vale si es del pago que hoy tiene la prenda (misma huella).
  const comprobanteGuardado = useMemo(
    () => interpretarComprobante(guardado, prenda.huellaPago),
    [guardado, prenda.huellaPago]
  );

  // useCallback mantiene la misma función entre renders; así el reloj que
  // pregunta por el pago no se reinicia sin necesidad. Al pagar se guarda
  // el comprobante en el navegador (con nombre y talla, para mostrarlo
  // igual aunque cambie la prenda).
  const alPagar = useCallback(
    (comprobante) => {
      setPagada(true);
      if (comprobante?.huella) {
        guardarComprobante(prenda.id, {
          ...comprobante,
          nombre: prenda.nombre,
          talla: prenda.talla,
        });
      }
    },
    [prenda.id, prenda.nombre, prenda.talla]
  );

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
      setVerPrenda(true);
      setYaSalio(true);
      setVista("prenda");
    });
  }

  // tipo: "anticipo" o "completo". Solo se manda el tipo: el monto lo
  // decide el servidor con lo que dice la base.
  async function apartar(tipo) {
    // Si ya tienes un cobro vigente, vuelves a verlo en lugar de pedir otro.
    if (cobro && cobro.venceEn > Date.now()) {
      if (cobro.tipo === tipo) {
        irAPago();
      } else {
        // La prenda está guardada con tu otro cobro: hasta que venza, no
        // se puede pedir uno nuevo.
        setMensaje(
          cobro.tipo === "completo"
            ? "Ya tienes un cobro de pago completo abierto. Págalo o espera a que venza para cambiar."
            : "Ya tienes un cobro de anticipo abierto. Págalo o espera a que venza para cambiar."
        );
      }
      return;
    }

    setCargando(tipo);
    setMensaje("");

    try {
      const respuesta = await fetch("/api/apartar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prendaId: prenda.id, tipo }),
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
      if (!respuesta.ok || !datos?.qrString || !datos?.cobroId || !Number.isFinite(datos?.monto)) {
        throw new Error("No se pudo crear el cobro");
      }

      // Guardamos cuándo vence usando los segundos que calculó el servidor,
      // así no dependemos de que el reloj de tu teléfono esté bien.
      irAPago({
        cobroId: datos.cobroId,
        qrString: datos.qrString,
        venceEn: Date.now() + datos.segundosRestantes * 1000,
        // Tipo y monto como los decidió el servidor (de la base).
        tipo: datos.tipo,
        monto: datos.monto,
      });
    } catch {
      setMensaje("No pude generar el cobro. Intenta otra vez.");
    } finally {
      setCargando(null);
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

  // Ya pagada en este navegador: al abrir la liga se ve el comprobante.
  if (prenda.estado === "apartada" && comprobanteGuardado && !verPrenda) {
    return (
      <ViewTransition key="comprobante" {...DESLIZAR}>
        <PantallaComprobante
          prenda={prenda}
          comprobante={comprobanteGuardado}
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
