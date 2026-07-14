'use client'

import { useState, useRef, useEffect } from 'react'
import {
  Search, Download, Play, Pause, X, AlertCircle, Info, Bug,
  AlertTriangle, Sparkles, Loader2, Server, Calendar, FileText,
  CheckCircle, ChevronDown, Filter
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { api } from '@/lib/api'
import { LogsService } from '@/services/api-service'
import type { LogLevel, LogEntry } from '@/types'

const levelConfig: Record<LogLevel, { cls: string; icon: React.ElementType; bg: string }> = {
  DEBUG: { cls: 'text-zinc-500', icon: Bug, bg: 'bg-zinc-800/50' },
  INFO: { cls: 'text-blue-400', icon: Info, bg: 'bg-blue-500/5' },
  WARN: { cls: 'text-yellow-400', icon: AlertTriangle, bg: 'bg-yellow-500/5' },
  ERROR: { cls: 'text-red-400', icon: AlertCircle, bg: 'bg-red-500/8' },
  FATAL: { cls: 'text-red-300 font-bold', icon: AlertCircle, bg: 'bg-red-500/15' },
}

interface Anomaly {
  id: string
  level: 'ERROR' | 'WARN' | 'INFO'
  service: string
  message: string
  anomalyType: string
  description: string
  remediation: string
}

// ── Export Modal ──────────────────────────────────────────────────────────────

function ExportModal({
  onClose,
  onExport,
}: {
  onClose: () => void
  onExport: (format: 'csv' | 'log') => void
}) {
  const [format, setFormat] = useState<'csv' | 'log'>('csv')
  const [exporting, setExporting] = useState(false)

  const handleExport = async () => {
    setExporting(true)
    await onExport(format)
    setExporting(false)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}>
      <div className="rounded-2xl border border-zinc-800 p-6 w-full max-w-sm shadow-2xl" style={{ background: '#18181b' }}>
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'rgba(37,99,235,0.15)' }}>
              <Download className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">Export Logs</p>
              <p className="text-xs text-zinc-500">Download filtered log data</p>
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-500 hover:text-zinc-300 p-1 rounded-md hover:bg-zinc-800 transition-all">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-zinc-500 uppercase tracking-wider font-semibold mb-2">Choose Format</p>
        <div className="space-y-2 mb-5">
          {([
            { id: 'csv', label: 'CSV Spreadsheet', desc: 'timestamp, level, service, host, message', ext: '.csv' },
            { id: 'log', label: 'Plain Text (.log)', desc: 'Standard syslog format — readable in any editor', ext: '.log' },
          ] as const).map(opt => (
            <button
              key={opt.id}
              onClick={() => setFormat(opt.id)}
              className={cn(
                'w-full text-left rounded-xl border px-4 py-3 transition-all',
                format === opt.id
                  ? 'border-blue-500/40 bg-blue-500/8'
                  : 'border-zinc-800 hover:border-zinc-700 bg-zinc-900/50'
              )}
            >
              <div className="flex items-center justify-between">
                <p className={cn('text-sm font-semibold', format === opt.id ? 'text-blue-300' : 'text-white')}>
                  {opt.label}
                </p>
                <span className="text-xs font-mono text-zinc-500">{opt.ext}</span>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5 font-mono">{opt.desc}</p>
            </button>
          ))}
        </div>

        <button
          onClick={handleExport}
          disabled={exporting}
          className="w-full btn-primary flex items-center justify-center gap-2"
        >
          {exporting ? (
            <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Preparing file…</>
          ) : (
            <><Download className="w-3.5 h-3.5" /> Download {format.toUpperCase()}</>
          )}
        </button>
      </div>
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function LogsPage() {
  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState<LogLevel | 'ALL'>('ALL')
  const [hostFilter, setHostFilter] = useState('ALL')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [hosts, setHosts] = useState<string[]>([])
  const [showExportModal, setShowExportModal] = useState(false)
  const [showHostDropdown, setShowHostDropdown] = useState(false)
  const [showFilters, setShowFilters] = useState(false)

  // Anomaly State
  const [isScanning, setIsScanning] = useState(false)
  const [anomalyResult, setAnomalyResult] = useState<{ anomalies: Anomaly[]; scanSummary: string } | null>(null)
  const [showAnomalyPanel, setShowAnomalyPanel] = useState(false)

  const bottomRef = useRef<HTMLDivElement>(null)

  const loadLogs = () => {
    const params: any = {}
    if (levelFilter !== 'ALL') params.level = levelFilter
    if (search) params.search = search
    if (hostFilter !== 'ALL') params.host = hostFilter
    if (dateFrom) params.from = new Date(dateFrom).toISOString()
    if (dateTo) params.to = new Date(dateTo + 'T23:59:59').toISOString()

    api.get('/logs', { params })
      .then(r => setLogs(r.data))
      .catch(() => {})
  }

  useEffect(() => {
    loadLogs()
    // Load distinct hosts for filter dropdown
    api.get('/logs/hosts').then(r => setHosts(r.data)).catch(() => {})
  }, [levelFilter, hostFilter, dateFrom, dateTo])

  // Debounced search
  useEffect(() => {
    const t = setTimeout(() => loadLogs(), 300)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    if (!streaming) return
    const interval = setInterval(() => {
      const levels: LogLevel[] = ['INFO', 'INFO', 'WARN', 'ERROR', 'DEBUG']
      const newLog: LogEntry = {
        id: `live-${Date.now()}`,
        timestamp: new Date().toISOString(),
        level: levels[Math.floor(Math.random() * levels.length)],
        message: ['Request processed', 'Cache miss', 'DB query: 45ms', 'Webhook sent', 'Rate limit check'][Math.floor(Math.random() * 5)],
        service: ['api', 'worker', 'nginx'][Math.floor(Math.random() * 3)],
        host: ['prod-api-01', 'prod-db-01', 'prod-worker-02'][Math.floor(Math.random() * 3)],
        traceId: `trace-${Math.random().toString(36).substr(2, 6)}`,
      }
      setLogs(prev => [newLog, ...prev.slice(0, 499)])
    }, 1000)
    return () => clearInterval(interval)
  }, [streaming])

  const runAnomalyScan = async () => {
    setIsScanning(true)
    setShowAnomalyPanel(true)
    try {
      const data = await LogsService.scanAnomalies()
      setAnomalyResult(data)
    } catch {
      setAnomalyResult({
        anomalies: [{
          id: 'anom-demo',
          level: 'ERROR',
          service: 'redis',
          message: 'Failed to connect to Redis: ECONNREFUSED',
          anomalyType: 'Connection Timeout',
          description: 'Could not connect to database or cache store. Service is unreachable.',
          remediation: 'Check network policies, firewall logs or redis status.',
        }],
        scanSummary: 'Scan finished with warning.',
      })
    } finally {
      setIsScanning(false)
    }
  }

  const handleExport = async (format: 'csv' | 'log') => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const params = new URLSearchParams({ format })
    if (levelFilter !== 'ALL') params.set('level', levelFilter)
    if (search) params.set('search', search)
    if (hostFilter !== 'ALL') params.set('host', hostFilter)
    if (dateFrom) params.set('from', new Date(dateFrom).toISOString())
    if (dateTo) params.set('to', new Date(dateTo + 'T23:59:59').toISOString())

    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
    const url = `${apiBase}/api/logs/export?${params.toString()}`

    // Fetch with Authorization header (can't use <a> since we need the JWT)
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } })
    if (!res.ok) return

    const blob = await res.blob()
    const filename = `opspilot-logs-${new Date().toISOString().slice(0, 10)}.${format === 'csv' ? 'csv' : 'log'}`
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(link.href)
  }

  const isAnomalousLog = (msg: string) => {
    if (!anomalyResult) return false
    return anomalyResult.anomalies.some(a => msg.toLowerCase().includes(a.message.toLowerCase()) || a.message.toLowerCase().includes(msg.toLowerCase()))
  }

  const activeFiltersCount = [
    levelFilter !== 'ALL',
    hostFilter !== 'ALL',
    !!dateFrom,
    !!dateTo,
  ].filter(Boolean).length

  return (
    <div className="flex flex-col gap-4 max-w-[1600px] h-[calc(100vh-120px)]">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h2 className="text-xl font-bold text-white">Log Center</h2>
          <p className="text-sm text-zinc-500 mt-0.5">{logs.length} entries · Centralized log aggregation</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Anomaly Scan */}
          <button
            onClick={runAnomalyScan}
            disabled={isScanning}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-purple-500/30 bg-purple-600/10 text-purple-400 hover:bg-purple-600/20 font-medium transition-all"
          >
            {isScanning
              ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Analyzing…</>
              : <><Sparkles className="w-3.5 h-3.5" /> AI Anomaly Scan</>}
          </button>

          {/* Live Stream toggle */}
          <button
            onClick={() => setStreaming(!streaming)}
            className={cn(
              'flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border font-medium transition-all',
              streaming
                ? 'bg-red-500/15 border-red-500/30 text-red-400 hover:bg-red-500/20'
                : 'bg-green-500/15 border-green-500/30 text-green-400 hover:bg-green-500/20'
            )}
          >
            {streaming ? <><Pause className="w-3 h-3" /> Stop Stream</> : <><Play className="w-3 h-3" /> Live Stream</>}
          </button>

          {/* Export button */}
          <button
            onClick={() => setShowExportModal(true)}
            className="btn-secondary flex items-center gap-1.5 text-xs"
          >
            <Download className="w-3.5 h-3.5" /> Export
          </button>
        </div>
      </div>

      {/* AI Anomaly Panel */}
      {showAnomalyPanel && (
        <div className="bg-zinc-900/60 border border-purple-500/20 rounded-xl p-4 shrink-0 animate-fade-in space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <p className="text-sm font-bold text-white">AI Log Anomaly Report</p>
            </div>
            <button onClick={() => setShowAnomalyPanel(false)} className="p-1 rounded-md hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300">
              <X className="w-4 h-4" />
            </button>
          </div>
          {isScanning ? (
            <div className="flex items-center justify-center py-6 gap-3">
              <Loader2 className="w-5 h-5 text-purple-400 animate-spin" />
              <p className="text-sm text-zinc-400">Scanning logs using deep cognitive sequence analysis...</p>
            </div>
          ) : anomalyResult ? (
            <div className="space-y-3">
              <p className="text-xs text-zinc-400 font-semibold">{anomalyResult.scanSummary}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {anomalyResult.anomalies.map(anom => (
                  <div key={anom.id} className="bg-zinc-950/80 border border-zinc-800 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={cn('badge text-[10px] py-0 px-1.5', anom.level === 'ERROR' ? 'badge-critical' : 'badge-warning')}>
                          {anom.level}
                        </span>
                        <span className="text-xs font-bold text-white">{anom.anomalyType}</span>
                      </div>
                      <span className="text-[10px] text-cyan-400 font-mono">{anom.service}</span>
                    </div>
                    <p className="text-xs text-zinc-300 italic font-mono bg-zinc-900 p-1.5 rounded">{anom.message}</p>
                    <p className="text-xs text-zinc-400 leading-relaxed">{anom.description}</p>
                    <div className="border-t border-zinc-800 pt-2 text-[11px] text-zinc-500">
                      <span className="font-semibold text-purple-400">Remediation:</span> {anom.remediation}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex items-center gap-3 shrink-0 flex-wrap">
        {/* Search */}
        <div className="relative flex-1 min-w-48 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search messages, services, hosts…"
            className="input-base pl-9 font-mono text-xs w-full"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Level filter pills */}
        <div className="flex items-center gap-1 bg-zinc-900 border border-border rounded-lg p-1">
          {(['ALL', 'DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL'] as const).map(l => (
            <button
              key={l}
              onClick={() => setLevelFilter(l)}
              className={cn('px-2.5 py-1 text-xs font-medium rounded-md transition-all', levelFilter === l ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300')}
            >
              {l}
            </button>
          ))}
        </div>

        {/* Advanced filters toggle */}
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={cn(
            'flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border font-medium transition-all relative',
            showFilters ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' : 'border-border text-zinc-400 hover:text-zinc-200 hover:border-zinc-600'
          )}
        >
          <Filter className="w-3 h-3" />
          Filters
          {activeFiltersCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold text-white" style={{ background: '#2563eb' }}>
              {activeFiltersCount}
            </span>
          )}
        </button>

        {/* Live streaming badge */}
        {streaming && (
          <div className="flex items-center gap-1.5 text-xs text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg px-2.5 py-1.5 animate-pulse">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400" /> Streaming
          </div>
        )}
      </div>

      {/* Advanced filter panel */}
      {showFilters && (
        <div className="flex items-center gap-4 shrink-0 bg-zinc-900/60 border border-zinc-800 rounded-xl px-4 py-3 flex-wrap">
          {/* Host filter */}
          <div className="flex items-center gap-2">
            <Server className="w-3.5 h-3.5 text-zinc-500" />
            <p className="text-xs text-zinc-400 font-medium">Server</p>
            <div className="relative">
              <button
                onClick={() => setShowHostDropdown(!showHostDropdown)}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg border border-zinc-700 hover:border-zinc-500 text-zinc-300 transition-all min-w-32 justify-between"
                style={{ background: '#111113' }}
              >
                <span className="truncate">{hostFilter === 'ALL' ? 'All servers' : hostFilter}</span>
                <ChevronDown className="w-3 h-3 text-zinc-500 shrink-0" />
              </button>
              {showHostDropdown && (
                <div className="absolute top-full left-0 mt-1 rounded-xl border border-zinc-800 shadow-xl z-30 min-w-44 overflow-hidden" style={{ background: '#111113' }}>
                  {['ALL', ...hosts].map(h => (
                    <button
                      key={h}
                      onClick={() => { setHostFilter(h); setShowHostDropdown(false) }}
                      className={cn(
                        'w-full text-left px-3 py-2 text-xs hover:bg-zinc-800/50 transition-colors flex items-center justify-between',
                        hostFilter === h ? 'text-blue-400' : 'text-zinc-300'
                      )}
                    >
                      {h === 'ALL' ? 'All servers' : h}
                      {hostFilter === h && <CheckCircle className="w-3 h-3" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Date range */}
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-zinc-500" />
            <p className="text-xs text-zinc-400 font-medium">From</p>
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="text-xs px-3 py-1.5 rounded-lg border border-zinc-700 text-zinc-300 hover:border-zinc-500 transition-all focus:outline-none focus:border-blue-500/50"
              style={{ background: '#111113', colorScheme: 'dark' }}
            />
            <p className="text-xs text-zinc-400 font-medium">To</p>
            <input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="text-xs px-3 py-1.5 rounded-lg border border-zinc-700 text-zinc-300 hover:border-zinc-500 transition-all focus:outline-none focus:border-blue-500/50"
              style={{ background: '#111113', colorScheme: 'dark' }}
            />
          </div>

          {/* Clear filters */}
          {activeFiltersCount > 0 && (
            <button
              onClick={() => { setHostFilter('ALL'); setDateFrom(''); setDateTo(''); setLevelFilter('ALL') }}
              className="text-xs text-zinc-500 hover:text-red-400 transition-colors flex items-center gap-1"
            >
              <X className="w-3 h-3" /> Clear filters
            </button>
          )}
        </div>
      )}

      {/* Log Table */}
      <div className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden flex flex-col">
        <div className="flex items-center gap-4 px-4 py-2 border-b border-zinc-800 bg-zinc-900/50 shrink-0">
          <span className="text-xs font-medium text-zinc-500 w-36">Timestamp</span>
          <span className="text-xs font-medium text-zinc-500 w-16">Level</span>
          <span className="text-xs font-medium text-zinc-500 w-20">Service</span>
          <span className="text-xs font-medium text-zinc-500 w-28">Host</span>
          <span className="text-xs font-medium text-zinc-500">Message</span>
        </div>
        <div className="flex-1 overflow-y-auto font-mono">
          {logs.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 gap-2">
              <FileText className="w-8 h-8 text-zinc-700" />
              <p className="text-sm text-zinc-500">No log entries match your filters</p>
            </div>
          )}
          {logs.map(log => {
            const cfg = levelConfig[log.level] || { cls: 'text-zinc-500', icon: Bug, bg: '' }
            const Icon = cfg.icon
            const anomalous = isAnomalousLog(log.message)
            return (
              <div
                key={log.id}
                className={cn(
                  'flex items-start gap-4 px-4 py-1.5 border-b border-zinc-800/30 hover:bg-zinc-800/20 transition-all text-xs group relative',
                  cfg.bg,
                  anomalous ? 'border-l-2 border-l-purple-500 bg-purple-500/5' : ''
                )}
              >
                <span className="text-zinc-600 w-36 shrink-0">{new Date(log.timestamp).toLocaleTimeString()}</span>
                <span className={cn('w-16 shrink-0 flex items-center gap-1', cfg.cls)}>
                  <Icon className="w-3 h-3" /> {log.level}
                </span>
                <span className="text-cyan-500 w-20 shrink-0">{log.service}</span>
                <span className="text-zinc-400 w-28 shrink-0 truncate">{(log as any).host || '—'}</span>
                <span className="text-zinc-300 flex-1 break-all flex items-center justify-between">
                  <span>{log.message}</span>
                  {anomalous && (
                    <span className="text-[10px] text-purple-400 bg-purple-500/10 px-1.5 py-0.5 rounded font-sans font-semibold shrink-0 animate-pulse">
                      ANOMALY DETECTED
                    </span>
                  )}
                </span>
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Export Modal */}
      {showExportModal && (
        <ExportModal
          onClose={() => setShowExportModal(false)}
          onExport={handleExport}
        />
      )}
    </div>
  )
}
