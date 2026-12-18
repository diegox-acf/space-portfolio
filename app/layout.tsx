import type { ReactNode } from 'react'

// Placeholder root layout from the scaffold (T003). T027 replaces it.
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
