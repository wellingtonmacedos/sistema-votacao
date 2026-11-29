"use client"

import { useEffect } from "react"

// Registra o service worker do PWA. Só cacheia estáticos (ver public/sw.js);
// as chamadas de API continuam indo direto à rede, para não exibir votação
// desatualizada.
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return

    const register = () => {
      navigator.serviceWorker.register("/sw.js").catch((error) => {
        console.error("Falha ao registrar o service worker:", error)
      })
    }

    if (document.readyState === "complete") {
      register()
      return
    }

    window.addEventListener("load", register)
    return () => window.removeEventListener("load", register)
  }, [])

  return null
}
