import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'AMPARO',
  description: 'Painel dos pais do AMPARO',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="pt">
      <body>{children}</body>
    </html>
  )
}
