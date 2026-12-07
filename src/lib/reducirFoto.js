// Achica una foto EN EL NAVEGADOR antes de enviarla: máximo 1600 px en su
// lado largo y en JPEG con calidad 0.85. Una foto de celular de 6 MB queda
// en unos cientos de KB, así sube rápido y cabe en el límite del servidor.
//
// Cómo funciona:
//  - createImageBitmap «abre» la imagen y la deja lista para dibujar. Con
//    imageOrientation: "from-image" respeta la orientación que guarda el
//    celular (si no, algunas fotos saldrían acostadas).
//  - Un canvas es un lienzo en memoria: dibujamos la foto ya achicada en él.
//  - canvas.toBlob la convierte en un Blob: un archivo en memoria (bytes +
//    tipo), que se puede mandar en un formulario como si fuera un archivo.

const LADO_MAXIMO = 1600;
const CALIDAD = 0.85;

// Abre la imagen. Si el navegador no acepta createImageBitmap con opciones,
// usamos una <img>, que en los navegadores actuales también respeta la
// orientación de la foto.
async function abrirImagen(archivo) {
  try {
    return await createImageBitmap(archivo, { imageOrientation: "from-image" });
  } catch {
    const url = URL.createObjectURL(archivo);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}

export async function reducirFoto(archivo) {
  let imagen;
  try {
    imagen = await abrirImagen(archivo);
  } catch {
    throw new Error("NO_SE_PUDO_LEER");
  }

  const ancho = imagen.width;
  const alto = imagen.height;
  if (!ancho || !alto) throw new Error("NO_SE_PUDO_LEER");

  const escala = Math.min(1, LADO_MAXIMO / Math.max(ancho, alto));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(ancho * escala);
  lienzo.height = Math.round(alto * escala);

  const ctx = lienzo.getContext("2d");
  // Fondo blanco: un PNG con partes transparentes no queda negro en JPEG.
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  imagen.close?.();

  const blob = await new Promise((resolver) =>
    lienzo.toBlob(resolver, "image/jpeg", CALIDAD)
  );
  if (!blob) throw new Error("NO_SE_PUDO_LEER");
  return blob;
}
