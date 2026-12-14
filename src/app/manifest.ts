import type { MetadataRoute } from "next";

/** Makes the site installable as an app ("Añadir a pantalla de inicio"). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Vico's Sport",
    short_name: "Vico's Sport",
    description: "Reserva tu horario en la cancha de futsal Vico's Sport.",
    lang: "es-BO",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#123a24",
    theme_color: "#123a24",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
