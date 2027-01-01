import type React from 'react'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Analytics } from '@vercel/analytics/next'
import { MotionConfig } from 'framer-motion'
import { Toaster } from 'sonner'
import { ServiceWorkerRegistration } from '@/components/service-worker-registration'
import './globals.css'

const geist = Geist({ subsets: ['latin'], variable: '--font-geist', display: 'swap' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' })

export const metadata: Metadata = {
  title: 'Violin Studio — Práctica interactiva',
  description:
    'Practica escalas y canciones de violín con detección de tono en tiempo real y partitura interactiva.',
  icons: {
    icon: [
      {
        url: '/icon-light-32x32.png',
        media: '(prefers-color-scheme: light)',
      },
      {
        url: '/icon-dark-32x32.png',
        media: '(prefers-color-scheme: dark)',
      },
      {
        url: '/icon.svg',
        type: 'image/svg+xml',
      },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  themeColor: '#0a0a0a',
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
}

/**
 * The root layout for the application.
 * @remarks This component wraps all pages and sets up the base `<html>` and `<body>`
 * elements, including fonts, reduced-motion config, toast notifications, and analytics.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="es"
      className={`dark ${geist.variable} ${geistMono.variable}`}
      style={{ colorScheme: 'dark' }}
    >
      <body className="font-sans antialiased">
        <a
          href="#main-content"
          className="bg-primary text-primary-foreground focus-visible:ring-ring sr-only fixed top-2 left-2 z-[100] rounded-md px-4 py-2 text-sm font-semibold focus:not-sr-only focus-visible:ring-2 focus-visible:outline-none"
        >
          Saltar al contenido principal
        </a>
        <MotionConfig reducedMotion="user">
          <ServiceWorkerRegistration />
          {children}
          <Toaster theme="dark" position="bottom-right" richColors />
        </MotionConfig>
        <Analytics />
      </body>
    </html>
  )
}
