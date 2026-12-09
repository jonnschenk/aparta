import { Suspense } from "react";
import EnlacePantalla from "../../../components/EnlacePantalla";
import { redirect } from "next/navigation";
import FormularioPublicar from "../../../components/FormularioPublicar";
import { obtenerVendedor } from "../../../lib/sesion";
import { leerTienda } from "../../../lib/tiendas";
import styles from "../../sitio.module.css";
import FondoPagina from "../../../components/FondoPagina";

export const metadata = { title: "Publicar prenda · Aparta" };

// Revisa la sesión (lee cookies, así que va detrás de <Suspense>). Sin
// sesión, a la entrada; sin tienda (o si no se pudo leer), al panel, que
// pide el nombre de la tienda primero.
async function SoloConSesion() {
  const vendedor = await obtenerVendedor();
  if (!vendedor) {
    redirect("/vender");
  }
  if (!(await leerTienda(vendedor.id))) {
    redirect("/vender/panel");
  }
  return <FormularioPublicar />;
}

export default function Publicar() {
  return (
    <main id="contenido" tabIndex={-1} className={styles.pantalla}>
      <FondoPagina color="#eef1f2" />
      <header className={styles.encabezado}>
        <EnlacePantalla
          direccion="atras"
          href="/vender/panel"
          className={styles.botonSecundario}
        >
          ← Tu panel
        </EnlacePantalla>
        <span className={styles.etiqueta}>Publicar</span>
      </header>

      <h1 className={styles.titulo}>Publica una prenda</h1>
      <p className={styles.texto}>
        Al terminar te damos su liga para compartirla.
      </p>

      <Suspense fallback={<p className={styles.texto}>Cargando…</p>}>
        <SoloConSesion />
      </Suspense>
    </main>
  );
}
