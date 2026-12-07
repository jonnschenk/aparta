import { Suspense } from "react";
import { notFound } from "next/navigation";
import Aparta from "../../../components/Aparta";
import { obtenerSupabase } from "../../../lib/supabase";
import { estadoVigente } from "../../../lib/prendas";

// La página pública de UNA prenda: /p/camiseta-negra, /p/otra-prenda...
// Es la que el vendedor comparte y donde el comprador aparta.

// Regresa la prenda, undefined si no existe, o null si falló la consulta.
async function leerPrenda(id) {
  if (!id || id.length > 100) return undefined;
  try {
    const { data, error } = await obtenerSupabase()
      .from("prendas")
      .select("id, nombre, talla, precio, anticipo, foto, estado, bloqueada_hasta")
      .eq("id", id)
      .maybeSingle();

    if (error) return null;
    if (!data) return undefined;

    return {
      id: data.id,
      nombre: data.nombre,
      talla: data.talla,
      precio: Number(data.precio),
      anticipo: Number(data.anticipo),
      foto: data.foto,
      estado: estadoVigente(data),
    };
  } catch {
    return null;
  }
}

// El id viene de la URL y la prenda cambia (bloqueada, apartada...), así que
// se lee en cada visita, detrás de <Suspense>.
async function PrendaEnVivo({ params }) {
  const { id } = await params;
  const prenda = await leerPrenda(id);

  if (prenda === undefined) {
    notFound();
  }
  if (prenda === null) {
    return (
      <main style={{ padding: 24 }}>
        <p>No pude cargar la prenda. Intenta de nuevo en un momento.</p>
      </main>
    );
  }

  return <Aparta prenda={prenda} />;
}

export default function PaginaPrenda({ params }) {
  return (
    <Suspense
      fallback={
        <main style={{ padding: 24 }}>
          <p>Cargando…</p>
        </main>
      }
    >
      <PrendaEnVivo params={params} />
    </Suspense>
  );
}
