import { Suspense } from "react";
import { notFound } from "next/navigation";
import Aparta from "../../../components/Aparta";
import CargandoPrenda from "../../../components/CargandoPrenda";
import { obtenerSupabase } from "../../../lib/supabase";
import { estadoVigente } from "../../../lib/prendas";
import { leerTienda } from "../../../lib/tiendas";
import { esPrendaDeDemo } from "../../../lib/demo";
import { huellaDePago } from "../../../lib/cobros";

// La página pública de UNA prenda: /p/camiseta-negra, /p/otra-prenda...
// Es la que el vendedor comparte y donde el comprador aparta.

// Regresa { prenda, tienda, logoDosPuntos }, undefined si la prenda no
// existe, o null si falló la consulta. La tienda es { nombre, instagram } o
// null; logoDosPuntos es true solo si la prenda es de la cuenta demo.
async function leerPrenda(id) {
  if (!id || id.length > 100) return undefined;
  try {
    const { data, error } = await obtenerSupabase()
      .from("prendas")
      .select(
        "id, nombre, talla, precio, anticipo, modo_pago, foto, estado, bloqueada_hasta, vendedor_id, archivada_en, pago_id"
      )
      .eq("id", id)
      .maybeSingle();

    if (error) return null;
    // Una prenda archivada («eliminada» por su vendedor) cuenta como si no
    // existiera: la liga da «no encontrada».
    if (!data || data.archivada_en) return undefined;

    // La tienda del vendedor de ESTA prenda. Si no tiene o si falla la
    // consulta, la página igual se muestra (con «Tienda» genérico).
    const tienda = await leerTienda(data.vendedor_id);

    // Al navegador solo va lo que la tarjeta muestra: ni vendedor_id, ni
    // cobro_id, ni el folio (pago_id), ni el código de entrega salen de aquí.
    const estado = estadoVigente(data);
    return {
      prenda: {
        id: data.id,
        nombre: data.nombre,
        talla: data.talla,
        precio: Number(data.precio),
        anticipo: Number(data.anticipo),
        foto: data.foto,
        estado,
        modoPago: data.modo_pago ?? "anticipo",
        // Solo la huella del folio, y solo si ya está apartada: con ella el
        // navegador de quien pagó reconoce su comprobante guardado.
        huellaPago: estado === "apartada" ? huellaDePago(data.pago_id) : null,
      },
      tienda: tienda ? { nombre: tienda.nombre, instagram: tienda.instagram ?? null } : null,
      // Se decide aquí, en el servidor; al navegador solo llega true/false.
      logoDosPuntos: esPrendaDeDemo(data.vendedor_id),
    };
  } catch {
    return null;
  }
}

// El id viene de la URL y la prenda cambia (bloqueada, apartada...), así que
// se lee en cada visita, detrás de <Suspense>.
async function PrendaEnVivo({ params }) {
  const { id } = await params;
  const resultado = await leerPrenda(id);

  if (resultado === undefined) {
    notFound();
  }
  if (resultado === null) {
    return (
      <main id="contenido" tabIndex={-1} style={{ padding: 24 }}>
        <div role="alert">
          <h1 style={{ fontSize: "1.25rem", fontWeight: 500 }}>
            No pude cargar la prenda. Intenta de nuevo en un momento.
          </h1>
        </div>
      </main>
    );
  }

  return (
    <Aparta
      prenda={resultado.prenda}
      tienda={resultado.tienda}
      logoDosPuntos={resultado.logoDosPuntos}
    />
  );
}

export default function PaginaPrenda({ params }) {
  return (
    <Suspense fallback={<CargandoPrenda />}>
      <PrendaEnVivo params={params} />
    </Suspense>
  );
}
