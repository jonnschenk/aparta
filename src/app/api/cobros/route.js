import { NextResponse } from "next/server";

const PEY_QR_URL = "https://api.pey.mx/codi/qr";

// PRUEBA: monto fijo de 1 centavo. Mas adelante el monto saldra de la prenda,
// siempre calculado aqui en el servidor, nunca enviado por el navegador.
const MONTO_PRUEBA = 0.01;
const SEGUNDOS_DE_APARTADO = 600; // 10 minutos (Pey exige minimo 360)

export async function POST() {
  const apiKey = process.env.PEY_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Falta PEY_API_KEY en .env.local" },
      { status: 500 }
    );
  }

  let respuesta;
  try {
    respuesta = await fetch(PEY_QR_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: MONTO_PRUEBA,
        concept: "Aparta: prueba",
        expiration: SEGUNDOS_DE_APARTADO,
        numRef: "1",
      }),
    });
  } catch {
    return NextResponse.json(
      { error: "No pude conectarme con Pey" },
      { status: 502 }
    );
  }

  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    return NextResponse.json(
      {
        error: "Pey rechazó el cobro",
        estado: respuesta.status,
        tipo: datos?.error?.type ?? null,
        mensaje: datos?.error?.message ?? null,
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ id: datos.id, qrString: datos.qrString });
}
