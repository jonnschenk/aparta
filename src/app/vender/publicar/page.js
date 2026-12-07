import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import FormularioPublicar from "../../../components/FormularioPublicar";
import { obtenerVendedor } from "../../../lib/sesion";
import styles from "../../sitio.module.css";

export const metadata = { title: "Publicar prenda · Aparta" };

// Revisa la sesión (lee cookies, así que va detrás de <Suspense>). Sin
// sesión, a la entrada.
async function SoloConSesion() {
  if (!(await obtenerVendedor())) {
    redirect("/vender");
  }
  return <FormularioPublicar />;
}

export default function Publicar() {
  return (
    <main className={styles.pantalla}>
      <header className={styles.encabezado}>
        <Link href="/vender/panel" className={styles.botonSecundario}>
          ← Tu panel
        </Link>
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
