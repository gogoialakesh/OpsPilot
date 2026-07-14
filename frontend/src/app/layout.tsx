import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'OpsPilot AI', template: '%s | OpsPilot AI' },
  description: 'AI-powered DevOps Engineer Platform — Monitor, Analyze, Remediate.',
  keywords: ['devops', 'monitoring', 'ai', 'infrastructure', 'incident management'],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased">{children}</body>
    </html>
  )
}
