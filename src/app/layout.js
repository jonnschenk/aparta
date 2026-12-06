import { Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], weight: ["500", "700", "800"] });

export const metadata = {
  title: "Aparta",
  description: "Se aparta cuando se paga.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es-MX">
      <body className={manrope.className}>{children}</body>
    </html>
  );
}
