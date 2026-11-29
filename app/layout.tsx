import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from 'sonner'
import { Providers } from './providers'

export const metadata: Metadata = {
  title: {
    template: '%s | CarRent Pro',
    default: 'CarRent Pro — Car Rental Management System',
  },
  description: 'Professional car rental management system for Pakistani businesses. Manage vehicles, bookings, customers, and payments in one place.',
  keywords: ['car rental', 'vehicle management', 'Pakistan', 'admin panel', 'fleet management'],
  authors: [{ name: 'CarRent Pro' }],
  robots: 'noindex, nofollow', // admin panel — not for public indexing
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Providers>
          {children}
        </Providers>
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            style: { fontFamily: 'Inter, system-ui, sans-serif' },
            duration: 4000,
          }}
        />
      </body>
    </html>
  )
}
