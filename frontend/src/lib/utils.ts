import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
}

export function formatDuration(seconds: number): string {
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

export function formatRelative(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diff = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (diff < 60) return `${diff}s ago`
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
  return `${Math.floor(diff / 86400)}d ago`
}

export function formatCurrency(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount)
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`
  return n.toString()
}

export function getSeverityColor(severity: string): string {
  switch (severity?.toUpperCase()) {
    case 'CRITICAL': return 'text-red-400'
    case 'HIGH': return 'text-orange-400'
    case 'MEDIUM': case 'WARNING': return 'text-yellow-400'
    case 'LOW': case 'INFO': return 'text-blue-400'
    default: return 'text-zinc-400'
  }
}

export function getSeverityBadgeClass(severity: string): string {
  switch (severity?.toUpperCase()) {
    case 'CRITICAL': return 'badge-critical'
    case 'HIGH': return 'badge-critical'
    case 'MEDIUM': case 'WARNING': return 'badge-warning'
    case 'LOW': case 'INFO': return 'badge-info'
    default: return 'badge-muted'
  }
}

export function getStatusColor(status: string): string {
  switch (status?.toUpperCase()) {
    case 'ONLINE': case 'RUNNING': case 'SUCCESS': case 'HEALTHY': return 'text-green-400'
    case 'OFFLINE': case 'EXITED': case 'FAILED': return 'text-red-400'
    case 'WARNING': case 'DEGRADED': case 'RESTARTING': return 'text-yellow-400'
    case 'MAINTENANCE': case 'PAUSED': case 'PENDING': return 'text-blue-400'
    default: return 'text-zinc-400'
  }
}

export function getStatusDotClass(status: string): string {
  switch (status?.toUpperCase()) {
    case 'ONLINE': case 'RUNNING': case 'SUCCESS': case 'HEALTHY': return 'bg-green-400'
    case 'OFFLINE': case 'EXITED': case 'FAILED': return 'bg-red-400'
    case 'WARNING': case 'DEGRADED': case 'RESTARTING': return 'bg-yellow-400'
    case 'MAINTENANCE': case 'PAUSED': case 'PENDING': return 'bg-blue-400'
    default: return 'bg-zinc-500'
  }
}

export function truncate(str: string, n: number): string {
  return str.length > n ? str.slice(0, n) + '...' : str
}

export function generateMockTimeSeries(points = 20, min = 0, max = 100, trend: 'up' | 'down' | 'stable' = 'stable'): { time: string; value: number }[] {
  const now = Date.now()
  let prev = (min + max) / 2
  return Array.from({ length: points }, (_, i) => {
    const noise = (Math.random() - 0.5) * (max - min) * 0.2
    const trendOffset = trend === 'up' ? (i / points) * (max - min) * 0.3 : trend === 'down' ? -(i / points) * (max - min) * 0.3 : 0
    prev = Math.max(min, Math.min(max, prev + noise + trendOffset / points))
    return {
      time: new Date(now - (points - i) * 60000).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      value: Math.round(prev * 10) / 10,
    }
  })
}
