# Comandos para las demos de Aparta

Todos los comandos de **Terminal** se corren dentro de la carpeta del
proyecto. Los de **SQL** se pegan en Supabase → SQL Editor → New query → Run.

> Las claves viven en `.env.local`. **No escribas comandos ahí**: `node` lee
> cada línea `NOMBRE=algo` como variable y eso rompe los scripts.

---

## 1. Arrancar el sitio en tu computadora

```
npm run dev
```

Se abre en `http://localhost:3000`. Para detenerlo: **Ctrl + C**.
Si cambias `.env.local`, detenlo y vuelve a arrancarlo (solo lo lee al inicio).

---

## 2. Simular un pago

Primero toca **Apartar** en la página de la prenda para que se genere el QR.
Después, en otra Terminal, corre el comando. **No escanees el QR con tu
banco**: es un cobro real de Pey.

El id de la prenda es la última parte de su liga: en `/p/libreta-zxni`, el id
es `libreta-zxni`.

### Prenda de ejemplo (camiseta-negra, cuenta demo)

```
node --env-file=.env.local scripts/simular-pago.mjs
```

(En la cuenta demo también puedes usar el botón **«Simular pago (demo)»** del
panel, sin Terminal.)

### Una prenda de tu cuenta de vendedor

Cambia `libreta-zxni` por el id de la prenda:

```
PRENDA_ID=libreta-zxni node --env-file=.env.local scripts/simular-pago.mjs
```

### Pago por notificación push (en lugar del QR)

Primero toca **«Mandarme el cobro»** en la pantalla de pago. Luego:

```
TIPO=pn PRENDA_ID=libreta-zxni node --env-file=.env.local scripts/simular-pago.mjs
```

Sin `PRENDA_ID` usa `camiseta-negra`. Si dice «no tiene una notificación
push en su bloqueo vigente», todavía no se mandó la notificación para ese
apartado.

### Si la liga está abierta en Vercel (no en localhost)

Agrega `URL_WEBHOOK` al principio:

```
URL_WEBHOOK=https://aparta-xi.vercel.app/api/webhook PRENDA_ID=libreta-zxni node --env-file=.env.local scripts/simular-pago.mjs
```

Solo funciona si el `PEY_WEBHOOK_SECRET` de `.env.local` es igual al de
Vercel. Si responde `400 Firma inválida`, no son iguales: prueba en localhost.

**Qué esperar:** `Respuesta del webhook: 200` y la pantalla del QR cambia sola
a «Apartada». Si dice «no tiene un cobro vigente», el QR venció (dura 10
minutos) o ya se pagó: toca Apartar otra vez.

---

## 3. Liberar una prenda (quitarle lo «apartado»)

### Prenda de ejemplo (camiseta-negra)

En el panel de la cuenta demo, toca **«Reiniciar demo»**. O en SQL:

```sql
update prendas
   set estado = 'disponible', bloqueada_hasta = null,
       cobro_id = null, pago_id = null, bloqueo_id = null
 where id = 'camiseta-negra';
```

### Una prenda de tu cuenta

Cambia `libreta-zxni` por el id de la prenda. **Nunca quites el `where`**: sin
él, se liberan TODAS las prendas de todos los vendedores.

```sql
update prendas
   set estado = 'disponible', bloqueada_hasta = null,
       cobro_id = null, pago_id = null, bloqueo_id = null
 where id = 'libreta-zxni';
```

### Ver cómo están todas las prendas

`archivada_en` con fecha = la prenda se eliminó desde el panel.

```sql
select id, nombre, estado, bloqueada_hasta, cobro_id, archivada_en
  from prendas
 order by id;
```

---

## 3b. Prendas eliminadas desde el panel

El vendedor ya puede eliminar sus prendas en el panel con el botón
**«Eliminar»** (no hace falta SQL). Solo aparece en prendas **disponibles**
y nunca en la cuenta demo.

Por dentro la prenda **no se borra**: se archiva (se le pone fecha en
`archivada_en`), porque los pagos apuntan a ella. Ya no sale en el panel, su
liga da «no encontrada» y nadie la puede apartar.

Si una prenda que se está apartando no se deja eliminar, espera unos minutos:
un apartado que venció solo se puede eliminar 5 minutos después, por si llega
un pago con retraso.

### Recuperar una prenda eliminada (desarchivar)

Cambia `libreta-zxni` por el id de la prenda. **Nunca quites el `where`**.

```sql
update prendas set archivada_en = null where id = 'libreta-zxni';
```

Vuelve a salir en el panel y su liga funciona otra vez.

---

## 4. Cuenta de demostración

### Generar una contraseña nueva

```
openssl rand -base64 24
```

Pégala en `.env.local` como `DEMO_VENDEDOR_CLAVE=...`.

### Crear la cuenta demo (o ver su id)

```
node --env-file=.env.local scripts/crear-vendedor-demo.mjs
```

Imprime el id del usuario: es el valor de `DEMO_VENDEDOR_ID`.

### Cambiarle la contraseña (después de cambiarla en .env.local)

```
node --env-file=.env.local scripts/crear-vendedor-demo.mjs --cambiar-clave
```

Luego cámbiala también en Vercel (Settings → Environment Variables) y vuelve
a desplegar; si no, el botón demo deja de funcionar en el sitio público.

---

## 5. Entrar a una cuenta sin esperar el correo

Genera una liga de entrada sin mandar correo (útil porque Supabase solo manda
unos pocos correos por hora). Cambia el correo por el de la cuenta:

```
node --env-file=.env.local scripts/liga-entrada.mjs correo@ejemplo.com
```

Para el sitio en Vercel:

```
BASE_URL=https://aparta-xi.vercel.app node --env-file=.env.local scripts/liga-entrada.mjs correo@ejemplo.com
```

⚠️ Esta liga da acceso a la cuenta de ese correo (y si no existe, la crea).
Solo córrelo en tu computadora y no compartas la liga.

---

## 6. Antes de que entren los jueces

1. Entra a la cuenta demo y toca **«Reiniciar demo»**.
2. Abre `https://aparta-xi.vercel.app/p/camiseta-negra` y revisa que diga
   **«Apartar con…»** y que se vea el logo de dos puntos.
