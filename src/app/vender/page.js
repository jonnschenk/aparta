import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import FormularioLiga from "../../components/FormularioLiga";
import { obtenerVendedor } from "../../lib/sesion";
import styles from "../sitio.module.css";

export const metadata = { title: "Entrar · Aparta" };

// Los únicos avisos que /vender sabe mostrar desde la URL. Así nadie puede
// poner un texto cualquiera en ?error= y que la página lo muestre.
const AVISOS = {
  liga: "La liga no sirvió o ya venció. Pide una nueva.",
};

// Esta parte lee las cookies (¿hay sesión?) y la URL, así que se resuelve en
// cada visita, detrás de <Suspense>.
async function Entrada({ searchParams }) {
  if (await obtenerVendedor()) {
    redirect("/vender/panel");
  }
  const { error } = await searchParams;
  return <FormularioLiga errorInicial={AVISOS[error] ?? ""} />;
}

export default function Vender({ searchParams }) {
  return (
    <main className={styles.pantalla}>
      <header className={styles.encabezado}>
        <Link href="/" className={styles.marca}>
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
  );
}
