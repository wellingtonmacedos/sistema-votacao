
import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Providers } from "@/components/providers"
import { ServiceWorkerRegister } from "@/components/service-worker-register"
import { Toaster as HotToaster } from "react-hot-toast"
import { APP_NAME, ORG_NAME } from "@/lib/org"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: `${APP_NAME} - ${ORG_NAME}`,
  description: `Sistema seguro para votação eletrônica em sessões da ${ORG_NAME}`,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_NAME,
  },
}

// theme-color e ajuste de tela para o modo standalone (app instalado).
export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        <Providers>
          {children}
          <ServiceWorkerRegister />
          <HotToaster 
            position="top-center"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#333',
                color: '#fff',
                fontWeight: 500,
              },
            }}
          />
        </Providers>
      </body>
    </html>
  )
}
