import { Manrope } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], weight: ["500", "700", "800"] });

// Fuentes de dos puntos, servidas desde el propio sitio (licencias OFL en
// ./fuentes). Solo dejan listas las variables --h (titulares) y --b (texto):
// la tarjeta de la prenda las usa; el resto de la app sigue con Manrope.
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
      <body className={manrope.className}>{children}</body>
    </html>
  );
}
