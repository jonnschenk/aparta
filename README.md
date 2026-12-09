This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Eliminar prendas

El vendedor elimina sus propias prendas desde el panel (`/vender/panel`), con
el botón **«Eliminar»** y una confirmación. Ya no hace falta hacerlo desde
SQL. El botón solo aparece en prendas disponibles y nunca en la cuenta demo.

Por dentro la fila **no se borra**: se archiva con la fecha en
`archivada_en`, porque las tablas `pagos` y `cobros_push` apuntan a
`prendas` y borrarla rompería el historial de pagos. Una prenda archivada no
sale en el panel, su liga `/p/...` da «no encontrada» y `apartar_prenda` la
rechaza.

Antes de usarlo hay que correr una vez `supabase/archivar_prendas.sql` en
Supabase → SQL Editor.

Para desarchivar una prenda a mano (cambia el id):

```sql
update prendas set archivada_en = null where id = '...';
```

Más comandos para las demos en [docs/comandos-demo.md](docs/comandos-demo.md).

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
