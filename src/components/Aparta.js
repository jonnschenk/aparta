"use client";

import { useState } from "react";
import TarjetaPrenda from "./TarjetaPrenda";
import PantallaPago from "./PantallaPago";

export default function Aparta({ prenda }) {
  const [vista, setVista] = useState("prenda");

  if (vista === "pago") {
    return <PantallaPago prenda={prenda} onVolver={() => setVista("prenda")} />;
  }

  return <TarjetaPrenda prenda={prenda} onApartar={() => setVista("pago")} />;
}
