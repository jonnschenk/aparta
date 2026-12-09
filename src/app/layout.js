import localFont from "next/font/local";
import SaltarContenido from "../components/SaltarContenido";
import "./globals.css";

// Fuentes de dos puntos, servidas desde el propio sitio (licencias OFL en
// ./fuentes). Dejan listas las variables --h (titulares) y --b (texto).
const poppins = localFont({
  src: "./fuentes/poppins-500-latin.woff2",
  weight: "500",
  variable: "--h",
});

const dmSans = localFont({
  src: "./fuentes/dm-sans-latin.woff2",
  weight: "300 600", // variable: un archivo cubre de 300 a 600
  variable: "--b",
});

export const metadata = {
  title: "Aparta",
  description: "Se aparta cuando se paga.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es-MX" className={`${poppins.variable} ${dmSans.variable}`}>
      <body>
        <SaltarContenido />
        {children}
      </body>
    </html>
  );
}
