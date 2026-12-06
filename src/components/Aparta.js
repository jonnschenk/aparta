"use client";

import { useState } from "react";
import TarjetaPrenda from "./TarjetaPrenda";
import PantallaPago from "./PantallaPago";

export default function Aparta({ prenda }) {
  const [vista, setVista] = useState("prenda");
  const [cobro, setCobro] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  async function apartar() {
    // Si ya tienes un cobro vigente, vuelves a verlo en lugar de pedir otro.
    if (cobro && cobro.venceEn > Date.now()) {
      setVista("pago");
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

      if (respuesta.status === 409) {
        setMensaje("Alguien más la está apartando. Prueba de nuevo en unos minutos.");
        return;
      }
      if (!respuesta.ok || !datos?.qrString) {
        throw new Error("No se pudo crear el cobro");
      }

      // Guardamos cuándo vence usando los segundos que calculó el servidor,
      // así no dependemos de que el reloj de tu teléfono esté bien.
      setCobro({
        qrString: datos.qrString,
        venceEn: Date.now() + datos.segundosRestantes * 1000,
      });
      setVista("pago");
    } catch {
      setMensaje("No pude generar el cobro. Intenta otra vez.");
    } finally {
      setCargando(false);
    }
  }

  if (vista === "pago" && cobro) {
    return (
      <PantallaPago
        prenda={prenda}
        cobro={cobro}
        onVolver={() => setVista("prenda")}
      />
    );
  }

  return (
    <TarjetaPrenda
      prenda={prenda}
      onApartar={apartar}
      cargando={cargando}
      mensaje={mensaje}
    />
  );
}
