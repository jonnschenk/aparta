# Aparta

**Aparta una prenda solo cuando el pago llega.**

Aparta ayuda a quien vende ropa por Instagram a dejar de perder ventas por
mensajes de «me la apartas» que nunca se pagan. La demo usa una tienda de
ejemplo llamada **dos puntos**.

- **Sitio:** https://aparta-xi.vercel.app
- **Prenda de ejemplo:** https://aparta-xi.vercel.app/p/camiseta-negra

## Cómo funciona

1. **El vendedor publica su prenda.** Entra con su correo, sin contraseña,
   sube la foto, el precio y el anticipo, y recibe una liga para compartir
   en Instagram.
2. **El comprador abre la liga y toca «Apartar».** Paga el anticipo con
   CoDi: escanea el QR o recibe la notificación en la app de su banco.
3. **La prenda queda apartada solo cuando el pago llega.** Mientras tanto,
   la prenda se guarda 12 minutos para que nadie más la tome. Si nadie
   paga, se libera sola.

## Con qué está hecho

| Parte | Herramienta |
| --- | --- |
| Sitio | Next.js 16 (App Router, Cache Components) y React 19 |
| Base de datos, sesión y fotos | Supabase (Postgres, Auth y Storage) |
| Pagos | Pey, cobros CoDi por QR y por notificación push |
| Publicación | Vercel |

Tipografías Poppins y DM Sans, servidas desde el propio sitio (licencias en
`src/app/fuentes/`).

## Arrancar en tu computadora

Necesitas Node.js 20.9 o más nuevo.

```bash
npm install
cp .env.example .env.local   # y llena los valores (abajo)
npm run dev
```

Abre http://localhost:3000.

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Sitio en modo desarrollo |
| `npm run build` | Compila la versión de producción |
| `npm run start` | Sirve la versión compilada |
| `npm run lint` | Revisa el código |

### Variables de entorno

Van en `.env.local` en tu computadora y en Vercel → Settings → Environment
Variables para el sitio publicado. **Nunca las subas al repositorio.**

| Variable | Para qué sirve |
| --- | --- |
| `SUPABASE_URL` | Dirección de tu proyecto de Supabase |
| `SUPABASE_PUBLISHABLE_KEY` | Clave pública: sesión del vendedor |
| `SUPABASE_SECRET_KEY` | Clave secreta: solo en el servidor y en los scripts |
| `PEY_API_KEY` | Crea los cobros CoDi en Pey |
| `PEY_WEBHOOK_SECRET` | Comprueba que los avisos de pago vienen de Pey |
| `DEMO_VENDEDOR_CORREO` | Correo de la cuenta de demostración |
| `DEMO_VENDEDOR_CLAVE` | Contraseña de la cuenta de demostración |
| `DEMO_VENDEDOR_ID` | Id de esa cuenta en Supabase Auth |

## Configurar Supabase

1. **Base de datos.** En Supabase → SQL Editor, corre
   `supabase/esquema.sql`. Crea todas las tablas, funciones, llaves e
   índices, sin datos.

   Los demás archivos de `supabase/` son el **historial de cambios** de la
   base que ya existe y ya vienen incluidos en `esquema.sql`. **No los
   corras en un proyecto nuevo:** algunos regresarían funciones a versiones
   viejas.

   | Archivo | Qué cambió |
   | --- | --- |
   | `vendedores.sql` | Cada prenda pertenece a un vendedor |
   | `bloqueo_id.sql` | Un id para cada bloqueo de una prenda |
   | `limite_intentos.sql` | Máximo de intentos de apartar por conexión |
   | `tiendas.sql` | Nombre e Instagram de la tienda de cada vendedor |
   | `cobro_push.sql` | Cobros por notificación push y `registrar_pago` |
   | `archivar_prendas.sql` | Eliminar (archivar) prendas desde el panel |
   | `pago_completo.sql` | Pago completo, código de entrega y entrega confirmada |

   Si cambias la base, agrega el cambio como un archivo nuevo y vuelve a
   exportar `esquema.sql` con:

   ```bash
   pg_dump "DIRECCIÓN_SESSION_POOLER_SIN_CONTRASEÑA" --schema-only \
     --schema=public --no-owner --no-privileges -f supabase/esquema.sql
   ```

   Después quita las líneas `\restrict` y `\unrestrict` y el
   `CREATE SCHEMA public`: el SQL Editor no entiende las primeras y el
   esquema `public` ya existe en todo proyecto, así que darían error.

2. **Fotos.** Crea en Storage un bucket público llamado `fotos`.
3. **Entrada por correo.** En Authentication → URL Configuration, agrega
   `https://tu-dominio/auth/confirm` (y `http://localhost:3000/auth/confirm`)
   a las Redirect URLs.
4. **Cuenta de demostración.** Corre
   `node --env-file=.env.local scripts/crear-vendedor-demo.mjs`
   y copia el id que imprime en `DEMO_VENDEDOR_ID`.

## Configurar Pey

1. Pon tu clave de API en `PEY_API_KEY`.
2. En Pey, registra el webhook con la dirección
   `https://tu-dominio/api/webhook` y los eventos
   `codi.qr.payment_received` y `codi.pn.payment_received`.
3. Copia el secreto del webhook en `PEY_WEBHOOK_SECRET`.
4. Agrega las dos variables en Vercel y vuelve a publicar.

Cada cobro que crea el sitio es un **cobro real** en Pey. Para probar sin
pagar, usa `scripts/simular-pago.mjs`.

## Cómo está organizado

```
src/
  app/
    page.js              Bienvenida de la tienda de ejemplo dos puntos (/)
    inicio/              Portada de Aparta (/inicio)
    p/[id]/              Página pública de una prenda: apartar y pagar
    vender/              Entrada, panel y publicar del vendedor
    api/
      apartar/           Bloquea la prenda y crea el cobro con QR
      notificar/         Manda el cobro como notificación push
      estado/            La pantalla de pago pregunta si ya se pagó
      webhook/           Recibe de Pey el aviso de pago
    auth/confirm/        Abre la sesión desde la liga del correo
  components/            Tarjeta, pago, bienvenida y transiciones
  lib/                   Supabase, cobros, validaciones y demo
  proxy.js               404 real para prendas que no existen
supabase/                esquema.sql (la base completa) e historial de cambios
scripts/                 Herramientas para pruebas y demos (solo locales)
docs/comandos-demo.md    Comandos para preparar y reiniciar la demo
```

## Seguridad

- La prenda se bloquea en la base de datos, así que dos personas no pueden
  apartarla al mismo tiempo.
- Cada conexión tiene un máximo de 5 intentos de apartar cada 10 minutos,
  porque cada intento puede crear un cobro real.
- El aviso de pago solo se acepta si viene firmado por Pey.
- Las claves secretas solo se usan en el servidor.
- `scripts/liga-entrada.mjs` crea ligas de entrada a **cualquier** cuenta:
  córrelo solo en tu computadora y nunca compartas la liga.

## Diseño y accesibilidad

- Se adapta desde 320 px hasta escritorio, también en horizontal y con zoom
  del 400 %.
- Pensada para cumplir WCAG 2.2 AA: contraste, controles de al menos 44 px,
  enlace «Saltar al contenido», foco visible al usar el teclado y avisos
  para lector de pantalla.
- Las pantallas cambian con una transición corta. Si la persona pidió menos
  movimiento en su sistema, el cambio es inmediato.

## Para la demo

Todos los comandos para simular pagos, liberar prendas, reiniciar la cuenta
demo y entrar sin esperar el correo están en
[docs/comandos-demo.md](docs/comandos-demo.md).

### Eliminar prendas

El vendedor elimina sus propias prendas desde el panel con el botón
**«Eliminar»** y una confirmación. El botón solo aparece en prendas
disponibles y nunca en la cuenta demo.

Por dentro la fila **no se borra**: se archiva con la fecha en
`archivada_en`, porque `pagos` y `cobros_push` apuntan a `prendas` y
borrarla rompería el historial de pagos. Una prenda archivada no sale en el
panel, su liga da «no encontrada» y nadie la puede apartar.

Para desarchivar una prenda a mano (cambia el id):

```sql
update prendas set archivada_en = null where id = '...';
```
