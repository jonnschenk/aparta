import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import CopiarLiga from "../../../components/CopiarLiga";
import { obtenerSupabase } from "../../../lib/supabase";
import { obtenerVendedor } from "../../../lib/sesion";
import { estadoVigente } from "../../../lib/prendas";
import { pesos } from "../../../lib/formato";
import { salir } from "../acciones";
import styles from "../../sitio.module.css";

export const metadata = { title: "Tu panel · Aparta" };

const NOMBRE_ESTADO = {
  disponible: "Disponible",
  bloqueada: "Apartando…",
  apartada: "Apartada",
};

// Las prendas de UN vendedor. El id sale de la sesión verificada en el
// servidor (obtenerVendedor), nunca de algo que mande el navegador. Se usa
// el cliente con clave secreta porque la tabla prendas no tiene políticas
// RLS: por eso el filtro por vendedor_id es obligatorio y va siempre.
async function leerPrendasDe(vendedorId) {
  const { data, error } = await obtenerSupabase()
    .from("prendas")
    .select("id, nombre, talla, precio, anticipo, foto, estado, bloqueada_hasta")
    .eq("vendedor_id", vendedorId)
    .order("nombre");
  if (error) {
    console.error("No pude leer las prendas del vendedor:", error.message);
    return null;
  }
  return data;
}

// Todo lo que depende de la sesión (y de la URL) va aquí, detrás de <Suspense>.
async function Contenido({ searchParams }) {
  const vendedor = await obtenerVendedor();
  if (!vendedor) {
    redirect("/vender");
  }

  const prendas = await leerPrendasDe(vendedor.id);

  // ?nueva={id} llega al terminar de publicar. Solo se muestra el aviso si
  // ese id está entre las prendas de ESTE vendedor.
  const { nueva } = await searchParams;
  const recienPublicada =
    typeof nueva === "string" ? prendas?.find((p) => p.id === nueva) : undefined;
  const rutaNueva = recienPublicada
    ? `/p/${encodeURIComponent(recienPublicada.id)}`
    : "";

  return (
    <>
      <h1 className={styles.titulo}>Tus prendas</h1>
      <p className={styles.correo}>{vendedor.correo}</p>

      {recienPublicada && (
        <div className={styles.nueva} role="status">
          <p className={styles.subtitulo}>
            Publicada. Copia su liga y compártela en Instagram.
          </p>
          <div className={styles.filaLiga}>
            <Link href={rutaNueva} className={styles.urlPrenda}>
              {rutaNueva}
            </Link>
            <CopiarLiga ruta={rutaNueva} />
          </div>
        </div>
      )}

      <Link href="/vender/publicar" className={`${styles.boton} ${styles.publicar}`}>
        Publicar prenda
      </Link>

      {prendas === null ? (
        <p className={`${styles.aviso} ${styles.vacio}`} role="alert">
          No pude cargar tus prendas. Intenta de nuevo en un momento.
        </p>
      ) : prendas.length === 0 ? (
        <div className={styles.vacio}>
          <h2 className={styles.subtitulo}>Aún no tienes prendas</h2>
          <p className={styles.texto}>
            Cuando publiques una, aparecerá aquí con su liga para compartir.
          </p>
        </div>
      ) : (
        <ul className={styles.lista}>
          {prendas.map((prenda) => {
            const estado = estadoVigente(prenda);
            const ruta = `/p/${encodeURIComponent(prenda.id)}`;
            return (
              <li key={prenda.id} className={styles.prenda}>
                {/* La foto es decorativa aquí: el nombre ya va al lado. */}
                {prenda.foto ? (
                  <img className={styles.miniatura} src={prenda.foto} alt="" />
                ) : (
                  <span className={styles.miniatura} />
                )}
                <div>
                  <div className={styles.filaPrenda}>
                    <h2 className={styles.nombrePrenda}>{prenda.nombre}</h2>
                    <span
                      className={`${styles.estado} ${
                        estado === "apartada" ? styles.estadoApartada : ""
                      }`}
                    >
                      {NOMBRE_ESTADO[estado] ?? estado}
                    </span>
                  </div>
                  <p className={styles.datos}>
                    Talla {prenda.talla} · {pesos(prenda.precio)} · Anticipo{" "}
                    {pesos(prenda.anticipo)}
                  </p>
                  <div className={styles.filaLiga}>
                    <Link href={ruta} className={styles.urlPrenda}>
                      {ruta}
                    </Link>
                    <CopiarLiga ruta={ruta} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export default function Panel({ searchParams }) {
  return (
    <main className={styles.pantalla}>
      <header className={styles.encabezado}>
        <Link href="/" className={styles.marca}>
          Aparta
        </Link>
        {/* «Salir» es un formulario: así funciona aunque JavaScript no
            haya cargado todavía. */}
        <form action={salir}>
          <button type="submit" className={styles.botonSecundario}>
            Salir
          </button>
        </form>
      </header>

      <Suspense fallback={<p className={styles.texto}>Cargando tus prendas…</p>}>
        <Contenido searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
