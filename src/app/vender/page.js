import { Suspense } from "react";
import Link from "next/link";
import Transicion from "../../components/Transicion";
import { redirect } from "next/navigation";
import FormularioLiga from "../../components/FormularioLiga";
import { obtenerVendedor } from "../../lib/sesion";
import { hayCuentaDemo } from "../../lib/demo";
import { entrarDemo } from "./acciones";
import styles from "../sitio.module.css";

export const metadata = { title: "Entrar · Aparta" };

// Los únicos avisos que /vender sabe mostrar desde la URL. Así nadie puede
// poner un texto cualquiera en ?error= y que la página lo muestre.
const AVISOS = {
  liga: "La liga no sirvió o ya venció. Pide una nueva.",
  demo: "No pude entrar a la cuenta de demostración. Intenta otra vez.",
};

// Esta parte lee las cookies (¿hay sesión?) y la URL, así que se resuelve en
// cada visita, detrás de <Suspense>.
async function Entrada({ searchParams }) {
  if (await obtenerVendedor()) {
    redirect("/vender/panel");
  }
  const { error } = await searchParams;
  return (
    <>
      <FormularioLiga errorInicial={AVISOS[error] ?? ""} />
      {/* Solo si el servidor tiene la cuenta demo configurada. El botón no
          lleva datos: el server action lee el correo y la contraseña de
          las variables del servidor. */}
      {hayCuentaDemo() && (
        <form action={entrarDemo} className={styles.entradaDemo}>
          <button type="submit" className={styles.botonSecundario}>
            Entrar a la cuenta de demostración
          </button>
        </form>
      )}
    </>
  );
}

export default function Vender({ searchParams }) {
  return (
    <Transicion>
      <main id="contenido" tabIndex={-1} className={styles.pantalla}>
        <header className={styles.encabezado}>
          <Link href="/inicio" transitionTypes={["nav-back"]} className={styles.marca}>
            Aparta
          </Link>
          <span className={styles.etiqueta}>Vendedores</span>
        </header>

        <h1 className={styles.titulo}>Entra a tu panel</h1>
        <p className={styles.texto}>
          Sin contraseña: te mandamos una liga a tu correo y con ella entras.
        </p>

        <Suspense fallback={<p className={styles.texto}>Cargando…</p>}>
          <Entrada searchParams={searchParams} />
        </Suspense>
      </main>
    </Transicion>
  );
}
