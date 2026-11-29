import type { MetadataRoute } from "next"
import { APP_NAME, ORG_NAME } from "@/lib/org"

// Manifesto do PWA. O Next gera /manifest.webmanifest e injeta o
// <link rel="manifest"> automaticamente. O nome curto é derivado do APP_NAME
// para caber embaixo do ícone na tela inicial.
export default function manifest(): MetadataRoute.Manifest {
  const shortName = APP_NAME.length > 12 ? APP_NAME.slice(0, 12).trimEnd() : APP_NAME

  return {
    name: `${APP_NAME} - ${ORG_NAME}`,
    short_name: shortName,
    description: `Sistema seguro para votação eletrônica em sessões da ${ORG_NAME}`,
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    lang: "pt-BR",
    background_color: "#ffffff",
    theme_color: "#0f172a",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }
}
