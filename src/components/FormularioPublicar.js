"use client";

import { useActionState, useEffect, useState } from "react";
import { publicarPrenda } from "../app/vender/publicar/acciones";
import { reducirFoto } from "../lib/reducirFoto";
import { validarPrenda, MAX_NOMBRE, MAX_TALLA } from "../lib/validarPrenda";
import styles from "../app/sitio.module.css";

// Las tres formas de cobrar. «Las dos» va primero y es la elegida al
// abrir el formulario.
const OPCIONES_PAGO = [
  { valor: "ambos", texto: "Las dos", ayuda: "Anticipo o pago completo, como prefiera quien compra." },
  { valor: "anticipo", texto: "Solo anticipo", ayuda: "El resto lo acuerdas tú." },
  { valor: "completo", texto: "Solo pago completo", ayuda: "Quien compra paga el total con CoDi." },
];

// Formulario para publicar una prenda. Es cliente porque achica la foto en
// el navegador, muestra la vista previa y avisa de errores al momento.
export default function FormularioPublicar() {
  const [estado, accion, publicando] = useActionState(publicarPrenda, null);
  const [foto, setFoto] = useState(null); // el Blob ya achicado
  const [vistaPrevia, setVistaPrevia] = useState("");
  const [preparando, setPreparando] = useState(false);
  const [erroresLocales, setErroresLocales] = useState({});
  // Controlado (con estado) porque decide si se ve el campo de anticipo, y
  // así tampoco se pierde cuando el servidor regresa errores.
  const [modoPago, setModoPago] = useState("ambos");
  const pideAnticipo = modoPago !== "completo";

  // Cuando cambia la vista previa, se libera la anterior de la memoria.
  useEffect(() => {
    if (!vistaPrevia) return;
    return () => URL.revokeObjectURL(vistaPrevia);
  }, [vistaPrevia]);

  // Los errores del servidor mandan; los del navegador se ven mientras tanto.
  const errores = { ...(estado?.errores ?? {}), ...erroresLocales };
  const textos = estado?.textos ?? {};

  async function alElegirFoto(evento) {
    const archivo = evento.target.files?.[0];
    setErroresLocales(({ foto: _quitar, ...resto }) => resto);
    if (!archivo) return;

    setPreparando(true);
    try {
      const reducida = await reducirFoto(archivo);
      setFoto(reducida);
      setVistaPrevia(URL.createObjectURL(reducida));
    } catch {
      setFoto(null);
      setVistaPrevia("");
      setErroresLocales((e) => ({
        ...e,
        foto: "No pude abrir esa foto. Prueba con otra o toma una nueva.",
      }));
    } finally {
      setPreparando(false);
    }
  }

  // Antes de enviar, revisar en el navegador para avisar rápido. Va en
  // onSubmit (y no dentro de la acción) porque si hay errores lo cancelamos
  // sin enviar nada, y el formulario conserva lo que ya escribiste.
  function revisar(evento) {
    const datos = new FormData(evento.currentTarget);
    const { errores: nuevos } = validarPrenda({
      nombre: datos.get("nombre"),
      talla: datos.get("talla"),
      precio: datos.get("precio"),
      anticipo: datos.get("anticipo"),
      modoPago: datos.get("modoPago"),
    });
    if (!foto) nuevos.foto = "Elige una foto de la prenda.";
    setErroresLocales(nuevos);
    if (Object.keys(nuevos).length > 0) evento.preventDefault();
  }

  // Ya revisado: meter la foto achicada en el FormData y mandarlo. El campo
  // de archivo no tiene «name», así que la foto original (la pesada) nunca
  // se envía.
  function enviar(formData) {
    formData.set("foto", foto, "foto.jpg");
    return accion(formData);
  }

  // Props comunes de accesibilidad para cada campo con su error.
  function propsDeCampo(campo) {
    return {
      "aria-invalid": errores[campo] ? true : undefined,
      "aria-describedby": errores[campo] ? `error-${campo}` : undefined,
    };
  }

  function mensajeDe(campo) {
    if (!errores[campo]) return null;
    return (
      <p id={`error-${campo}`} className={styles.aviso} role="alert">
        {errores[campo]}
      </p>
    );
  }

  const ocupado = publicando || preparando;

  return (
    <form action={enviar} onSubmit={revisar} className={styles.formulario} noValidate>
      <div>
        <label className={styles.etiquetaCampo} htmlFor="foto">
          Foto
        </label>
        {/* accept="image/*": en el celular deja elegir de la galería o
            tomar una foto con la cámara. El campo va oculto; lo que se ve y
            se toca es el recuadro de abajo, que es su etiqueta. */}
        <input
          id="foto"
          className={styles.soloLector}
          type="file"
          accept="image/*"
          onChange={alElegirFoto}
          {...propsDeCampo("foto")}
        />
        <label className={styles.zonaFoto} htmlFor="foto">
          {vistaPrevia ? (
            <img className={styles.vistaPrevia} src={vistaPrevia} alt="Vista previa de la foto" />
          ) : (
            <span className={styles.texto}>
              {preparando ? "Preparando la foto…" : "Toca para elegir o tomar una foto"}
            </span>
          )}
        </label>
        {vistaPrevia && (
          <p className={styles.datos}>
            {preparando ? "Preparando la foto…" : "Toca la foto para cambiarla."}
          </p>
        )}
        {mensajeDe("foto")}
      </div>

      <div>
        <label className={styles.etiquetaCampo} htmlFor="nombre">
          Nombre
        </label>
        <input
          id="nombre"
          name="nombre"
          className={styles.campo}
          maxLength={MAX_NOMBRE}
          defaultValue={textos.nombre}
          autoComplete="off"
          {...propsDeCampo("nombre")}
        />
        {mensajeDe("nombre")}
      </div>

      <div>
        <label className={styles.etiquetaCampo} htmlFor="talla">
          Talla
        </label>
        <input
          id="talla"
          name="talla"
          className={styles.campo}
          maxLength={MAX_TALLA}
          defaultValue={textos.talla}
          autoComplete="off"
          {...propsDeCampo("talla")}
        />
        {mensajeDe("talla")}
      </div>

      {/* fieldset + legend: el lector de pantalla lee la pregunta antes de
          cada opción. Son radios nativos: se eligen con flechas. */}
      <fieldset
        className={styles.opcionesPago}
        aria-describedby={errores.modoPago ? "error-modoPago" : undefined}
      >
        <legend className={styles.etiquetaCampo}>¿Cómo te pueden pagar?</legend>
        {OPCIONES_PAGO.map((opcion) => (
          <label key={opcion.valor} className={styles.opcionPago}>
            <input
              type="radio"
              name="modoPago"
              value={opcion.valor}
              checked={modoPago === opcion.valor}
              onChange={() => setModoPago(opcion.valor)}
            />
            <span>
              <span className={styles.textoOpcion}>{opcion.texto}</span>
              <span className={styles.ayudaOpcion}>{opcion.ayuda}</span>
            </span>
          </label>
        ))}
        {mensajeDe("modoPago")}
      </fieldset>

      <div className={pideAnticipo ? styles.dosColumnas : undefined}>
        <div>
          <label className={styles.etiquetaCampo} htmlFor="precio">
            Precio (MXN)
          </label>
          <input
            id="precio"
            name="precio"
            className={styles.campo}
            inputMode="decimal"
            placeholder="400.00"
            defaultValue={textos.precio}
            {...propsDeCampo("precio")}
          />
          {mensajeDe("precio")}
        </div>
        {/* Con «Solo pago completo» no se pide anticipo: el campo sale del
            formulario (y el servidor lo ignora). */}
        {pideAnticipo && (
          <div>
            <label className={styles.etiquetaCampo} htmlFor="anticipo">
              Anticipo (MXN)
            </label>
            <input
              id="anticipo"
              name="anticipo"
              className={styles.campo}
              inputMode="decimal"
              placeholder="100.00"
              defaultValue={textos.anticipo}
              {...propsDeCampo("anticipo")}
            />
            {mensajeDe("anticipo")}
          </div>
        )}
      </div>

      {mensajeDe("general")}

      <button type="submit" className={styles.boton} disabled={ocupado}>
        {publicando ? "Publicando…" : "Publicar"}
      </button>
    </form>
  );
}
