import { Suspense } from "react";
import { connection } from "next/server";
import Aparta from "../components/Aparta";
import { obtenerSupabase } from "../lib/supabase";

const PRENDA_ID = "camiseta-negra";

async function leerPrenda() {
  try {
    const { data, error } = await obtenerSupabase()
      .from("prendas")
      .select("id, nombre, talla, precio, anticipo, foto, estado, bloqueada_hasta")
      .eq("id", PRENDA_ID)
      .maybeSingle();

    if (error || !data) return null;

    // Un bloqueo que ya vencio cuenta como disponible.
    const vencida =
      data.estado === "bloqueada" &&
      data.bloqueada_hasta &&
      new Date(data.bloqueada_hasta) < new Date();

    return {
      id: data.id,
      nombre: data.nombre,
      talla: data.talla,
      precio: Number(data.precio),
      anticipo: Number(data.anticipo),
      foto: data.foto,
      estado: vencida ? "disponible" : data.estado,
    };
  } catch {
    return null;
  }
}

// La prenda cambia (bloqueada, apartada...), así que se lee en cada visita.
async function PrendaEnVivo() {
  await connection();
  const prenda = await leerPrenda();

  if (!prenda) {
    return (
      <main style={{ padding: 24 }}>
        <p>No pude cargar la prenda. Intenta de nuevo en un momento.</p>
      </main>
    );
  }

  return <Aparta prenda={prenda} />;
}

export default function Inicio() {
  return (
    <Suspense
      fallback={
        <main style={{ padding: 24 }}>
          <p>Cargando…</p>
        </main>
      }
    >
      <PrendaEnVivo />
    </Suspense>
  );
}
