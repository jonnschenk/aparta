/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: {
      // Un server action acepta 1 MB por defecto. La foto ya achicada suele
      // pesar unos cientos de KB, pero algunas pasan de 1 MB; el bucket
      // acepta hasta 2 MB, así que el servidor también.
      bodySizeLimit: "2mb",
    },
  },
};

export default nextConfig;
