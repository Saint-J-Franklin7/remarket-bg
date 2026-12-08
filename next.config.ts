import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Photos déjà pré-optimisées (WebP 1200x1200, scripts/normalize-product-images.mjs).
    // Évite l'optimiseur Vercel, dont le quota épuisé renvoyait 402 et cassait les images.
    unoptimized: true,
    remotePatterns: [
      // Ajouter ici les domaines CDN des photos produits quand elles seront hébergées
      // Exemple: { hostname: 'res.cloudinary.com' }
    ],
  },
};

export default nextConfig;
