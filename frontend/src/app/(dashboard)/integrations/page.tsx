'use client'

import { useState, useEffect } from 'react'
import {
  Plug, Check, Search, Database, HardDrive, Layers,
  Server, RefreshCw, Loader2, AlertCircle, ExternalLink,
  Activity, Clock, Cpu, Wifi, WifiOff, X, ChevronRight,
  Terminal, Box, Hash, Globe, Copy
} from 'lucide-react'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'

// ── Types ────────────────────────────────────────────────────────────────────

interface Integration {
  id: string
  name: string
  status: 'CONNECTED' | 'DISCONNECTED'
  type: string
  icon: string
  details: string
}

interface ParsedInstance {
  name: string
  port: string
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function parseDockerInstances(details: string): ParsedInstance[] {
  const match = details.match(/Docker Instances \(\d+\): (.+)$/)
  if (!match) return []
  return match[1].split(', ').map(entry => {
    // entry like: "opspilot-postgres (0.0.0.0:5439->5432/tcp)"
    const nameMatch = entry.match(/^([^\s(]+)/)
    const portMatch = entry.match(/\(([^)]+)\)/)
    return {
      name: nameMatch ? nameMatch[1] : entry,
      port: portMatch ? portMatch[1] : '—',
    }
  })
}

function getDefaultPort(id: string): string {
  const ports: Record<string, string> = {
    postgres: '5432', redis: '6379', mongodb: '27017',
    qdrant: '6333', minio: '9000', docker: 'socket',
  }
  return ports[id] || '—'
}

function getConnectionString(id: string, instances: ParsedInstance[]): string {
  const port = instances[0]?.port?.match(/:(\d+)->/)?.[1] || getDefaultPort(id)
  switch (id) {
    case 'postgres': return `postgresql://user:pass@localhost:${port}/mydb`
    case 'redis': return `redis://localhost:${port}`
    case 'mongodb': return `mongodb://localhost:${port}/mydb`
    case 'qdrant': return `http://localhost:${port}`
    case 'minio': return `http://localhost:${port} (S3 compatible)`
    case 'docker': return `unix:///var/run/docker.sock`
    default: return `localhost:${port}`
  }
}

function getDocsUrl(id: string): string {
  const docs: Record<string, string> = {
    postgres: 'https://www.postgresql.org/docs/',
    redis: 'https://redis.io/docs/',
    mongodb: 'https://www.mongodb.com/docs/',
    qdrant: 'https://qdrant.tech/documentation/',
    minio: 'https://min.io/docs/minio/',
    docker: 'https://docs.docker.com/',
  }
  return docs[id] || '#'
}

// ── Integration Icon ──────────────────────────────────────────────────────────

function IntegrationIcon({ id, status, size = 'md' }: { id: string; status: string; size?: 'sm' | 'md' | 'lg' }) {
  const connected = status === 'CONNECTED'
  const cls = size === 'lg' ? 'w-8 h-8' : size === 'sm' ? 'w-4 h-4' : 'w-6 h-6'
  const icons: Record<string, React.ReactNode> = {
    postgres: <Database className={cn(cls, connected ? 'text-blue-400' : 'text-zinc-600')} />,
    redis: <Server className={cn(cls, connected ? 'text-red-400' : 'text-zinc-600')} />,
    mongodb: <Database className={cn(cls, connected ? 'text-green-400' : 'text-zinc-600')} />,
    qdrant: <Database className={cn(cls, connected ? 'text-yellow-400' : 'text-zinc-600')} />,
    minio: <HardDrive className={cn(cls, connected ? 'text-orange-400' : 'text-zinc-600')} />,
    docker: <Layers className={cn(cls, connected ? 'text-cyan-400' : 'text-zinc-600')} />,
  }
  return (icons[id] || <Plug className={cn(cls, connected ? 'text-zinc-400' : 'text-zinc-600')} />) as React.ReactElement
}

// ── Inspect Panel (right-side drawer) ─────────────────────────────────────────

function InspectPanel({ integration, onClose }: { integration: Integration; onClose: () => void }) {
  const connected = integration.status === 'CONNECTED'
  const instances = parseDockerInstances(integration.details)
  const connStr = getConnectionString(integration.id, instances)
  const hasNative = integration.details.includes('Native Instance')
  const [copied, setCopied] = useState(false)

  const copyConnStr = () => {
    navigator.clipboard.writeText(connStr).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="flex-1 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className="w-full max-w-md flex flex-col border-l border-zinc-800 shadow-2xl overflow-y-auto"
        style={{ background: '#111113' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center">
              <IntegrationIcon id={integration.id} status={integration.status} />
            </div>
            <div>
              <p className="text-sm font-bold text-white">{integration.name}</p>
              <span className="text-xs text-zinc-500 font-mono">{integration.type}</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 p-6 space-y-6">

          {/* Status */}
          <div>
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Status</p>
            <div className={cn(
              'flex items-center gap-3 rounded-xl border px-4 py-3',
              connected
                ? 'bg-green-500/8 border-green-500/20'
                : 'bg-red-500/8 border-red-500/20'
            )}>
              <div className={cn('w-2.5 h-2.5 rounded-full', connected ? 'bg-green-400 animate-pulse' : 'bg-red-400')} />
              <div className="flex-1">
                <p className={cn('text-sm font-semibold', connected ? 'text-green-400' : 'text-red-400')}>
                  {connected ? 'Service Reachable' : 'Service Unreachable'}
                </p>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {connected ? 'Detected via Docker / native process scan' : 'Not found in running processes or Docker containers'}
                </p>
              </div>
              {connected && <Check className="w-4 h-4 text-green-400 shrink-0" />}
            </div>
          </div>

          {/* Connection String */}
          {connected && (
            <div>
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Connection String</p>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800">
                  <div className="flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-zinc-500" />
                    <span className="text-xs text-zinc-500">Example DSN</span>
                  </div>
                  <button
                    onClick={copyConnStr}
                    className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
                  >
                    {copied ? <><Check className="w-3 h-3 text-green-400" /> Copied</> : <><Copy className="w-3 h-3" /> Copy</>}
                  </button>
                </div>
                <code className="block px-3 py-3 text-xs text-orange-300 font-mono break-all">
                  {connStr}
                </code>
              </div>
            </div>
          )}

          {/* Detected Instances */}
          {connected && (
            <div>
              <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Detected Instances</p>
              <div className="space-y-2">

                {/* Native process */}
                {hasNative && (
                  <div className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3">
                    <Cpu className="w-4 h-4 text-blue-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-white">Native Process</p>
                      <p className="text-[11px] text-zinc-500 font-mono mt-0.5">localhost:{getDefaultPort(integration.id)}</p>
                    </div>
                    <span className="text-[10px] font-semibold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full">NATIVE</span>
                  </div>
                )}

                {/* Docker instances */}
                {instances.map((inst, i) => (
                  <div key={i} className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3">
                    <Box className="w-4 h-4 text-cyan-400 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-white truncate">{inst.name}</p>
                      <p className="text-[11px] text-zinc-500 font-mono mt-0.5 truncate">{inst.port}</p>
                    </div>
                    <span className="text-[10px] font-semibold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full">DOCKER</span>
                  </div>
                ))}

                {!hasNative && instances.length === 0 && (
                  <p className="text-xs text-zinc-500 italic">No instances parsed from details</p>
                )}
              </div>
            </div>
          )}

          {/* Raw Details */}
          <div>
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Raw Detection Output</p>
            <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4">
              <p className="text-xs font-mono text-zinc-400 leading-relaxed break-words">{integration.details}</p>
            </div>
          </div>

          {/* Default Port */}
          <div>
            <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-3">Network</p>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-zinc-500 mb-1">
                  <Hash className="w-3 h-3" />
                  <span className="text-[10px] uppercase tracking-wider">Default Port</span>
                </div>
                <p className="text-sm font-bold text-white font-mono">{getDefaultPort(integration.id)}</p>
              </div>
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3">
                <div className="flex items-center gap-1.5 text-zinc-500 mb-1">
                  <Globe className="w-3 h-3" />
                  <span className="text-[10px] uppercase tracking-wider">Host</span>
                </div>
                <p className="text-sm font-bold text-white font-mono">localhost</p>
              </div>
            </div>
          </div>

          {/* Docs Link */}
          <a
            href={getDocsUrl(integration.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between w-full px-4 py-3 rounded-xl border border-zinc-800 hover:border-zinc-600 bg-zinc-900 hover:bg-zinc-800 transition-all group"
          >
            <div className="flex items-center gap-2">
              <ExternalLink className="w-3.5 h-3.5 text-zinc-500 group-hover:text-blue-400 transition-colors" />
              <span className="text-xs font-medium text-zinc-400 group-hover:text-white transition-colors">
                Open {integration.name} Documentation
              </span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-300 transition-colors" />
          </a>
        </div>
      </div>
    </div>
  )
}

// ── Status Badge ──────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const connected = status === 'CONNECTED'
  return (
    <div className={cn(
      'flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full',
      connected
        ? 'bg-green-500/10 border border-green-500/20 text-green-400'
        : 'bg-red-500/10 border border-red-500/20 text-red-400'
    )}>
      <span className={cn('w-1.5 h-1.5 rounded-full', connected ? 'bg-green-400 animate-pulse' : 'bg-red-400')} />
      {connected ? 'Connected' : 'Offline'}
    </div>
  )
}

// ── Integration Card ──────────────────────────────────────────────────────────

function IntegrationCard({
  integration,
  onInspect,
}: {
  integration: Integration
  onInspect: (i: Integration) => void
}) {
  const connected = integration.status === 'CONNECTED'
  const dockerMatch = integration.details.match(/Docker Instances \((\d+)\)/)
  const containerCount = dockerMatch ? parseInt(dockerMatch[1]) : 0

  return (
    <div className={cn(
      'rounded-2xl border p-5 flex flex-col gap-4 transition-all hover:scale-[1.01]',
      connected
        ? 'border-green-500/15 bg-card hover:border-green-500/30'
        : 'border-zinc-800 bg-card opacity-70 hover:opacity-90'
    )}>
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={cn(
            'w-11 h-11 rounded-xl border flex items-center justify-center shrink-0',
            connected ? 'border-zinc-700 bg-zinc-800' : 'border-zinc-800 bg-zinc-900'
          )}>
            <IntegrationIcon id={integration.id} status={integration.status} />
          </div>
          <div>
            <p className="text-sm font-bold text-white">{integration.name}</p>
            <span className="text-[11px] text-zinc-500 font-mono uppercase tracking-wider">{integration.type}</span>
          </div>
        </div>
        <StatusBadge status={integration.status} />
      </div>

      {/* Details */}
      <div className={cn(
        'rounded-xl border p-3 text-xs font-mono leading-relaxed line-clamp-3',
        connected ? 'bg-zinc-900/60 border-zinc-800 text-zinc-300' : 'bg-zinc-900/30 border-zinc-800/50 text-zinc-600'
      )}>
        {integration.details}
      </div>

      {/* Stats row */}
      {connected && (
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-center">
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">Status</p>
            <div className="flex items-center justify-center gap-1 text-green-400">
              <Activity className="w-3 h-3" />
              <span className="text-xs font-bold">Live</span>
            </div>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-center">
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">Instances</p>
            <p className="text-xs font-bold text-white">{containerCount > 0 ? containerCount : 1}</p>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-2.5 text-center">
            <p className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">Port</p>
            <p className="text-xs font-bold text-white font-mono">{getDefaultPort(integration.id)}</p>
          </div>
        </div>
      )}

      {/* Inspect button */}
      <button
        onClick={() => onInspect(integration)}
        className={cn(
          'w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-semibold transition-all border',
          connected
            ? 'bg-zinc-900 border-zinc-700 text-zinc-300 hover:bg-blue-600/10 hover:text-blue-400 hover:border-blue-500/40'
            : 'bg-zinc-900/50 border-zinc-800/50 text-zinc-600 hover:bg-zinc-800/50 hover:text-zinc-400 hover:border-zinc-700'
        )}
      >
        <ExternalLink className="w-3.5 h-3.5" />
        {connected ? 'Inspect' : 'View Details'}
      </button>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function IntegrationsPage() {
  const [integrations, setIntegrations] = useState<Integration[]>([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<string>('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date())
  const [refreshing, setRefreshing] = useState(false)
  const [selected, setSelected] = useState<Integration | null>(null)

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    else setRefreshing(true)
    setError(null)
    try {
      const res = await api.get('/integrations')
      setIntegrations(res.data)
      setLastRefresh(new Date())
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load integrations. Is the backend running?')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    load()
    const interval = setInterval(() => load(true), 5000)
    return () => clearInterval(interval)
  }, [])

  const categories = ['ALL', ...Array.from(new Set(integrations.map(i => i.type)))]

  const filtered = integrations.filter(i => {
    const matchSearch =
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.details.toLowerCase().includes(search.toLowerCase())
    return matchSearch && (filter === 'ALL' || i.type === filter)
  })

  const connectedCount = integrations.filter(i => i.status === 'CONNECTED').length
  const totalCount = integrations.length

  return (
    <div className="space-y-6 max-w-[1600px]">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Service Integrations</h2>
          <p className="text-sm text-zinc-500 mt-0.5">
            {loading ? 'Scanning local environment…' : `${connectedCount} of ${totalCount} services connected · auto-detected from your machine`}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <Clock className="w-3.5 h-3.5" />
            {lastRefresh.toLocaleTimeString()}
          </div>
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-border text-zinc-400 hover:text-zinc-200 hover:border-zinc-600 transition-all"
          >
            <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin')} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stats Bar */}
      {!loading && !error && (
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Total Services', value: totalCount, icon: Plug, color: 'text-zinc-400' },
            { label: 'Connected', value: connectedCount, icon: Wifi, color: 'text-green-400' },
            { label: 'Offline', value: totalCount - connectedCount, icon: WifiOff, color: 'text-red-400' },
            { label: 'Uptime', value: '99.9%', icon: Cpu, color: 'text-blue-400' },
          ].map(stat => {
            const Icon = stat.icon
            return (
              <div key={stat.label} className="bg-card border border-border rounded-xl px-4 py-3 flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-zinc-800 flex items-center justify-center shrink-0">
                  <Icon className={cn('w-4 h-4', stat.color)} />
                </div>
                <div>
                  <p className="text-xs text-zinc-500">{stat.label}</p>
                  <p className="text-lg font-bold text-white">{stat.value}</p>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search services…"
            className="input-base pl-9 text-xs w-full"
          />
        </div>
        <div className="flex items-center gap-1 bg-zinc-900 border border-border rounded-lg p-1">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={cn(
                'px-3 py-1 text-xs font-medium rounded-md transition-all',
                filter === cat ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl px-5 py-4">
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-red-400">Failed to load integrations</p>
            <p className="text-xs text-red-400/70 mt-0.5">{error}</p>
          </div>
          <button
            onClick={() => load()}
            className="ml-auto text-xs px-3 py-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-all"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <div key={i} className="bg-card border border-border rounded-2xl p-5 animate-pulse h-52">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-11 h-11 rounded-xl bg-zinc-800" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-24 bg-zinc-800 rounded" />
                  <div className="h-2.5 w-16 bg-zinc-800/50 rounded" />
                </div>
              </div>
              <div className="h-16 bg-zinc-800/30 rounded-xl mb-4" />
              <div className="h-8 bg-zinc-800/30 rounded-xl" />
            </div>
          ))}
        </div>
      )}

      {/* Integration Cards */}
      {!loading && !error && (
        <>
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <div className="w-12 h-12 rounded-2xl bg-zinc-900 border border-zinc-800 flex items-center justify-center">
                <Plug className="w-5 h-5 text-zinc-600" />
              </div>
              <p className="text-sm font-semibold text-zinc-400">No integrations match your search</p>
              <p className="text-xs text-zinc-600">Try clearing the search or changing the filter</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filtered.map(integration => (
                <IntegrationCard
                  key={integration.id}
                  integration={integration}
                  onInspect={setSelected}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Inspect Side Panel */}
      {selected && (
        <InspectPanel
          integration={selected}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
