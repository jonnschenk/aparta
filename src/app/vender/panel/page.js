import { Suspense } from "react";
import Link from "next/link";
import EnlacePantalla from "../../../components/EnlacePantalla";
import { redirect } from "next/navigation";
import BotonEliminar from "../../../components/BotonEliminar";
import CopiarLiga from "../../../components/CopiarLiga";
import EntregaPrenda from "../../../components/EntregaPrenda";
import FormularioTienda from "../../../components/FormularioTienda";
import { obtenerSupabase } from "../../../lib/supabase";
import { obtenerVendedor } from "../../../lib/sesion";
import { estadoVigente } from "../../../lib/prendas";
import { leerTienda } from "../../../lib/tiendas";
import { esVendedorDemo } from "../../../lib/demo";
import { pesos } from "../../../lib/formato";
import { fechaYHora } from "../../../lib/comprobante";
import { salir } from "../acciones";
import { reiniciarDemo, simularPago } from "./acciones";
import styles from "../../sitio.module.css";
import FondoPagina from "../../../components/FondoPagina";

export const metadata = { title: "Tu panel · Aparta" };

const NOMBRE_ESTADO = {
  disponible: "Disponible",
  bloqueada: "Apartando…",
  apartada: "Apartada",
};

// Cómo cobra la prenda, para la línea de datos.
function textoCobro(prenda) {
  const modo = prenda.modo_pago ?? "anticipo";
  if (modo === "completo") return "Solo pago completo";
  if (modo === "ambos") return `Anticipo ${pesos(prenda.anticipo)} o pago completo`;
  return `Anticipo ${pesos(prenda.anticipo)}`;
}

// El estado que se muestra. Una prenda pagada (estado «apartada») con
// código de entrega está «Por entregar» hasta que el vendedor confirma; las
// pagadas antes de pago_completo.sql no tienen código y siguen «Apartada».
function nombreEstado(estado, prenda) {
  if (estado === "apartada" && prenda.entregada_en) return "Entregada";
  if (estado === "apartada" && prenda.codigo_entrega) return "Por entregar";
  return NOMBRE_ESTADO[estado] ?? estado;
}

// Los únicos avisos que el panel sabe mostrar desde la URL (?aviso=...).
const AVISOS = {
  pago: "No pude simular el pago. Puede que el cobro ya venció o ya estaba pagado.",
  reinicio: "No pude reiniciar la demo. Intenta otra vez.",
  eliminar:
    "No pude eliminar la prenda. Puede que alguien la esté apartando; intenta en unos minutos.",
  eliminarDemo: "La cuenta de demostración no puede eliminar prendas.",
};

// Las prendas de UN vendedor. El id sale de la sesión verificada en el
// servidor (obtenerVendedor), nunca de algo que mande el navegador. Se usa
// el cliente con clave secreta porque la tabla prendas no tiene políticas
// RLS: por eso el filtro por vendedor_id es obligatorio y va siempre.
// Las prendas archivadas («eliminadas») no se muestran.
async function leerPrendasDe(vendedorId) {
  const { data, error } = await obtenerSupabase()
    .from("prendas")
    .select(
      "id, nombre, talla, precio, anticipo, foto, estado, bloqueada_hasta, cobro_id, " +
        "modo_pago, tipo_pago, monto_cobro, codigo_entrega, entregada_en"
    )
    .eq("vendedor_id", vendedorId)
    .is("archivada_en", null)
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

  // La tienda y las prendas se piden a la vez (no una después de la otra).
  const [tienda, prendas] = await Promise.all([
    leerTienda(vendedor.id),
    leerPrendasDe(vendedor.id),
  ]);
  const demo = esVendedorDemo(vendedor);

  const { nueva, editar, aviso } = await searchParams;

  // ?nueva={id} llega al terminar de publicar. Solo se muestra el aviso si
  // ese id está entre las prendas de ESTE vendedor.
  const recienPublicada =
    typeof nueva === "string" ? prendas?.find((p) => p.id === nueva) : undefined;
  const rutaNueva = recienPublicada
    ? `/p/${encodeURIComponent(recienPublicada.id)}`
    : "";
  const textoAviso = typeof aviso === "string" ? AVISOS[aviso] : undefined;

  // Sin tienda todavía: primero se le pone nombre. No se puede publicar
  // hasta tenerla (y /vender/publicar también lo revisa). La cuenta demo
  // nunca ve este formulario: su tienda se crea desde Supabase.
  if (tienda === undefined && !demo) {
    return (
      <div className={styles.columnaFormulario}>
        <h1 className={styles.titulo}>Tu tienda</h1>
        <p className={styles.texto}>
          Antes de publicar, ponle nombre a tu tienda. Es lo que verán tus
          compradores arriba de cada prenda.
        </p>
        <p className={styles.correo}>{vendedor.correo}</p>
        <FormularioTienda />
      </div>
    );
  }

  return (
    <>
      <h1 className={styles.titulo}>Tus prendas</h1>

      {tienda === null ? (
        <p className={`${styles.aviso} ${styles.tienda}`} role="alert">
          No pude cargar tu tienda. Intenta de nuevo en un momento.
        </p>
      ) : tienda === undefined ? (
        // Solo llega aquí la cuenta demo sin tienda.
        <p className={`${styles.texto} ${styles.tienda}`}>
          La cuenta de demostración aún no tiene tienda.
        </p>
      ) : editar === "1" && !demo ? (
        <FormularioTienda tienda={tienda} editando />
      ) : (
        <div className={styles.tienda}>
          <div className={styles.filaPrenda}>
            <h2 className={styles.subtitulo}>{tienda.nombre}</h2>
            {/* La cuenta demo no puede cambiar su tienda. */}
            {!demo && (
              <Link href="/vender/panel?editar=1" className={styles.liga}>
                Editar
              </Link>
            )}
          </div>
          {tienda.instagram && (
            <p className={styles.datos}>@{tienda.instagram}</p>
          )}
        </div>
      )}
      <p className={styles.correo}>{vendedor.correo}</p>

      {demo && (
        <div className={styles.demo}>
          <p className={styles.datos}>
            <strong>Cuenta de demostración:</strong> los pagos simulados no
            mueven dinero.
          </p>
          <form action={reiniciarDemo}>
            <button type="submit" className={styles.botonSecundario}>
              Reiniciar demo
            </button>
          </form>
        </div>
      )}

      {textoAviso && (
        <p className={`${styles.aviso} ${styles.tienda}`} role="alert">
          {textoAviso}
        </p>
      )}

      {recienPublicada && (
        <div className={styles.nueva} role="status">
          <p className={styles.subtitulo}>
            Publicada. Copia su liga y compártela en Instagram.
          </p>
          <div className={styles.filaLiga}>
            <EnlacePantalla href={rutaNueva} className={styles.urlPrenda}>
              {rutaNueva}
            </EnlacePantalla>
            <CopiarLiga ruta={rutaNueva} />
          </div>
        </div>
      )}

      {tienda && (
        <EnlacePantalla
          href="/vender/publicar"
          className={`${styles.boton} ${styles.publicar}`}>
          Publicar prenda
        </EnlacePantalla>
      )}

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
            // Pagada (con código): se puede entregar o ya se entregó.
            const pagada = estado === "apartada" && Boolean(prenda.codigo_entrega);
            const montoPagado = Number(prenda.monto_cobro ?? prenda.anticipo);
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
                      {nombreEstado(estado, prenda)}
                    </span>
                  </div>
                  <p className={styles.datos}>
                    Talla {prenda.talla} · {pesos(prenda.precio)} · {textoCobro(prenda)}
                  </p>
                  {/* Qué se pagó, con el monto de la base. */}
                  {pagada && (
                    <p className={styles.tipoPagado}>
                      {prenda.tipo_pago === "completo" ? "Pagada completa" : "Anticipo pagado"}
                      {" · "}
                      {pesos(montoPagado)}
                    </p>
                  )}
                  {/* La liga sola en su fila, para que se lea completa. */}
                  <EnlacePantalla
                    href={ruta}
                    className={`${styles.urlPrenda} ${styles.ligaPrenda}`}>
                    {ruta}
                  </EnlacePantalla>
                  {/* Debajo, las acciones: «Copiar liga» (la principal) a la
                      izquierda y «Eliminar» (discreta) a la derecha, lejos
                      una de otra para no tocarla por error. */}
                  <div className={styles.accionesPrenda}>
                    <CopiarLiga ruta={ruta} />
                    {/* Solo prendas disponibles, y nunca en la cuenta demo.
                        La server action vuelve a revisar las dos cosas. */}
                    {!demo && estado === "disponible" && (
                      <BotonEliminar prendaId={prenda.id} nombre={prenda.nombre} />
                    )}
                  </div>
                  {/* Pagada: confirmar la entrega con el código del
                      comprador, o la fecha en que se entregó. */}
                  {pagada && (
                    <EntregaPrenda
                      prendaId={prenda.id}
                      entregadaTexto={fechaYHora(prenda.entregada_en)}
                    />
                  )}
                  {/* Solo la cuenta demo, y solo si hay un cobro vivo. Del
                      navegador solo viaja el id de la prenda: el cobro y el
                      monto los busca el server action en la base. */}
                  {demo && estado === "bloqueada" && prenda.cobro_id && (
                    <form action={simularPago} className={styles.filaLiga}>
                      <input type="hidden" name="prendaId" value={prenda.id} />
                      <button type="submit" className={styles.botonSecundario}>
                        Simular pago (demo)
                      </button>
                    </form>
                  )}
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
    <main id="contenido" tabIndex={-1} className={`${styles.pantalla} ${styles.pantallaAncha}`}>
      <FondoPagina color="#eef1f2" />
      <header className={styles.encabezado}>
        <EnlacePantalla direccion="atras" href="/inicio" className={styles.marca}>
          Aparta
        </EnlacePantalla>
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
