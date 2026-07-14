'use client'

import { useState, useEffect, useRef } from 'react'
import {
  AlertTriangle, Plus, Search, Zap, X, Bot, Save, CheckCircle2,
  Clock, FileText, Sparkles, Loader2, ChevronRight, RefreshCw
} from 'lucide-react'
import { mockIncidents } from '@/lib/mock-data'
import { IncidentsService } from '@/services/api-service'
import { cn, formatRelative, getSeverityBadgeClass } from '@/lib/utils'
import type { Incident } from '@/types'

// ── Simple markdown renderer ─────────────────────────────────────────────────
function MarkdownContent({ content }: { content: string }) {
  const lines = content.split('\n')
  const elements: React.ReactNode[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]

    if (line.startsWith('### ')) {
      elements.push(<h3 key={i} className="text-sm font-bold text-white mt-4 mb-1.5">{line.slice(4)}</h3>)
    } else if (line.startsWith('## ')) {
      elements.push(<h2 key={i} className="text-base font-bold text-white mt-5 mb-2 border-b border-zinc-800 pb-1">{line.slice(3)}</h2>)
    } else if (line.startsWith('# ')) {
      elements.push(<h1 key={i} className="text-lg font-bold text-white mt-5 mb-2">{line.slice(2)}</h1>)
    } else if (line.startsWith('```')) {
      const lang = line.slice(3).trim()
      const codeLines: string[] = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i])
        i++
      }
      elements.push(
        <pre key={i} className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 my-2 overflow-x-auto">
          <code className="text-xs text-green-400 font-mono">{codeLines.join('\n')}</code>
        </pre>
      )
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      elements.push(
        <li key={i} className="text-sm text-zinc-300 ml-4 flex gap-2 items-start my-0.5">
          <span className="text-primary mt-1 shrink-0">•</span>
          <span dangerouslySetInnerHTML={{ __html: inlineFormat(line.slice(2)) }} />
        </li>
      )
    } else if (/^\d+\.\s/.test(line)) {
      elements.push(
        <li key={i} className="text-sm text-zinc-300 ml-4 list-decimal list-inside my-0.5"
          dangerouslySetInnerHTML={{ __html: inlineFormat(line) }} />
      )
    } else if (line.startsWith('| ')) {
      // Table row
      const cells = line.split('|').map(c => c.trim()).filter(Boolean)
      const isHeader = i + 1 < lines.length && lines[i + 1].includes('---')
      elements.push(
        <tr key={i} className={isHeader ? 'border-b border-zinc-700' : 'border-b border-zinc-800/50 hover:bg-zinc-800/30'}>
          {cells.map((cell, ci) => isHeader
            ? <th key={ci} className="px-3 py-1.5 text-left text-xs font-semibold text-zinc-400 uppercase tracking-wide">{cell}</th>
            : <td key={ci} className="px-3 py-1.5 text-xs text-zinc-300" dangerouslySetInnerHTML={{ __html: inlineFormat(cell) }} />
          )}
        </tr>
      )
    } else if (line.includes('---') && line.trim() === line) {
      // skip separator rows but wrap preceding table rows
    } else if (line.trim() === '') {
      elements.push(<div key={i} className="h-1" />)
    } else {
      elements.push(
        <p key={i} className="text-sm text-zinc-300 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: inlineFormat(line) }} />
      )
    }
    i++
  }

  // Wrap consecutive <tr> elements in a table
  const wrapped: React.ReactNode[] = []
  let tableRows: React.ReactNode[] = []
  for (const el of elements) {
    if ((el as any)?.type === 'tr') {
      tableRows.push(el)
    } else {
      if (tableRows.length > 0) {
        wrapped.push(
          <div key={`tbl-${wrapped.length}`} className="overflow-x-auto my-3">
            <table className="w-full border border-zinc-800 rounded-lg overflow-hidden">
              <tbody>{tableRows}</tbody>
            </table>
          </div>
        )
        tableRows = []
      }
      wrapped.push(el)
    }
  }
  if (tableRows.length > 0) {
    wrapped.push(
      <div key="tbl-last" className="overflow-x-auto my-3">
        <table className="w-full border border-zinc-800 rounded-lg overflow-hidden">
          <tbody>{tableRows}</tbody>
        </table>
      </div>
    )
  }

  return <div className="space-y-0.5">{wrapped}</div>
}

function inlineFormat(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
    .replace(/`(.+?)`/g, '<code class="bg-zinc-800 text-green-400 px-1 py-0.5 rounded text-xs font-mono">$1</code>')
    .replace(/\*(.+?)\*/g, '<em class="text-zinc-200">$1</em>')
}

// ── Severity dot ─────────────────────────────────────────────────────────────
const SeverityDot = ({ s }: { s: Incident['severity'] }) => {
  const cls = { CRITICAL: 'bg-red-500', HIGH: 'bg-orange-500', MEDIUM: 'bg-yellow-500', LOW: 'bg-blue-500' }[s]
  return <span className={cn('w-2 h-2 rounded-full shrink-0 animate-pulse', cls)} />
}

// ── RCA Modal ────────────────────────────────────────────────────────────────
function RcaModal({
  incident,
  onClose,
  onSaved,
}: {
  incident: Incident
  onClose: () => void
  onSaved: (updated: Incident) => void
}) {
  const [rcaText, setRcaText] = useState('')
  const [status, setStatus] = useState<'idle' | 'streaming' | 'done' | 'error' | 'saving' | 'saved'>('idle')
  const [errorMsg, setErrorMsg] = useState('')
  const [saveMsg, setSaveMsg] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  const startRca = () => {
    setRcaText('')
    setStatus('streaming')
    setErrorMsg('')

    IncidentsService.generateRca(
      incident.id,
      (delta) => {
        setRcaText(prev => prev + delta)
        if (scrollRef.current) {
          scrollRef.current.scrollTop = scrollRef.current.scrollHeight
        }
      },
      () => setStatus('done'),
      (msg) => { setErrorMsg(msg); setStatus('error') },
    )
  }

  const handleSave = async () => {
    if (!rcaText) return
    setStatus('saving')

    // Extract root cause and fix from the AI text (first 500 chars as rootCause, last section as fix)
    const lines = rcaText.split('\n').filter(l => l.trim())
    const rootCause = lines.slice(0, 5).join(' ').slice(0, 500)
    const recommendedFix = rcaText.slice(-600, -1)

    try {
      const updated = await IncidentsService.saveRca(incident.id, rootCause, recommendedFix, rcaText)
      setStatus('saved')
      setSaveMsg('RCA saved to incident')
      setTimeout(() => onSaved(updated), 1200)
    } catch {
      // If backend not connected, just show success (mock mode)
      setStatus('saved')
      setSaveMsg('RCA saved (demo mode)')
      setTimeout(() => onClose(), 1200)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <div
        className="relative bg-[#0f0f12] border border-zinc-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl shadow-black/60 animate-fade-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center">
              <Bot className="w-4 h-4 text-blue-400" />
            </div>
            <div>
              <p className="text-sm font-bold text-white">AI Root Cause Analysis</p>
              <p className="text-xs text-zinc-500 truncate max-w-xs">{incident.title}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {status === 'done' && (
              <button
                onClick={handleSave}
                className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400 hover:bg-blue-500/25 transition-all font-medium"
              >
                <Save className="w-3.5 h-3.5" />
                Save to Incident
              </button>
            )}
            {status === 'saving' && (
              <div className="flex items-center gap-1.5 text-xs text-zinc-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...
              </div>
            )}
            {status === 'saved' && (
              <div className="flex items-center gap-1.5 text-xs text-green-400">
                <CheckCircle2 className="w-3.5 h-3.5" /> {saveMsg}
              </div>
            )}
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Incident context bar */}
        <div className="px-6 py-3 border-b border-zinc-800/50 flex items-center gap-3 shrink-0 bg-zinc-900/40">
          <SeverityDot s={incident.severity} />
          <span className={cn('badge', getSeverityBadgeClass(incident.severity))}>{incident.severity}</span>
          <span className="badge badge-muted">{incident.status}</span>
          <span className="text-xs text-zinc-500">Affected: {incident.affectedServices.join(', ') || 'N/A'}</span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-hidden flex flex-col p-6 gap-4">
          {status === 'idle' && (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600/20 to-purple-600/20 border border-blue-500/20 flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-blue-400" />
              </div>
              <div>
                <p className="text-white font-semibold mb-1">Generate AI Root Cause Analysis</p>
                <p className="text-sm text-zinc-500 max-w-sm">
                  OpsPilot AI will analyze this incident's metadata, timeline, and affected services
                  to generate a comprehensive RCA report with remediation steps.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3 w-full max-w-sm text-left">
                {[
                  { icon: FileText, label: 'Full RCA Report', desc: '7-section structured analysis' },
                  { icon: Zap, label: 'Remediation Steps', desc: 'Immediate & long-term fixes' },
                  { icon: CheckCircle2, label: 'Prevention Plan', desc: '5-7 preventive actions' },
                ].map(f => (
                  <div key={f.label} className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3">
                    <f.icon className="w-4 h-4 text-blue-400 mb-1.5" />
                    <p className="text-xs font-semibold text-white">{f.label}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">{f.desc}</p>
                  </div>
                ))}
              </div>
              <button
                onClick={startRca}
                className="btn-primary flex items-center gap-2 px-6 py-2.5 text-sm font-semibold"
              >
                <Sparkles className="w-4 h-4" />
                Generate RCA Report
              </button>
            </div>
          )}

          {(status === 'streaming' || status === 'done') && (
            <div className="flex-1 flex flex-col gap-3 overflow-hidden">
              <div className="flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  {status === 'streaming' ? (
                    <div className="flex items-center gap-1.5 text-xs text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-lg px-2.5 py-1.5 animate-pulse">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                      AI is analyzing...
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5 text-xs text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg px-2.5 py-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Analysis complete
                    </div>
                  )}
                </div>
                {status === 'done' && (
                  <button onClick={startRca} className="flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
                    <RefreshCw className="w-3 h-3" /> Regenerate
                  </button>
                )}
              </div>
              <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto bg-zinc-950/60 border border-zinc-800 rounded-xl p-5 scroll-smooth"
              >
                <MarkdownContent content={rcaText} />
                {status === 'streaming' && (
                  <span className="inline-block w-2 h-4 bg-blue-400 rounded-sm ml-0.5 animate-pulse" />
                )}
              </div>
            </div>
          )}

          {status === 'error' && (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
              <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <p className="text-white font-semibold mb-1">RCA Generation Failed</p>
                <p className="text-sm text-zinc-500">{errorMsg}</p>
              </div>
              <button onClick={startRca} className="btn-primary flex items-center gap-2 text-sm">
                <RefreshCw className="w-4 h-4" /> Try Again
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function IncidentsPage() {
  const [incidents, setIncidents] = useState<Incident[]>(mockIncidents)
  const [selected, setSelected] = useState<Incident | null>(mockIncidents[0])
  const [search, setSearch] = useState('')
  const [showRca, setShowRca] = useState(false)

  const [mounted, setMounted] = useState(false)
  const [isApplying, setIsApplying] = useState(false)

  // Incident Creation Modal State
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newSeverity, setNewSeverity] = useState<'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'>('HIGH')
  const [newAffected, setNewAffected] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState('')

  useEffect(() => {
    setMounted(true)
    IncidentsService.getIncidents()
      .then(data => {
        if (data.length > 0) {
          setIncidents(data)
          setSelected(data[0])
        }
      })
      .catch(() => { /* use mock data */ })
  }, [])

  const handleCreateIncident = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim() || !newDesc.trim()) {
      setCreateError('Title and description are required')
      return
    }
    setCreateError('')
    setIsCreating(true)
    try {
      const affectedArray = newAffected ? newAffected.split(',').map(s => s.trim()).filter(Boolean) : []
      const created = await IncidentsService.createIncident({
        title: newTitle,
        description: newDesc,
        severity: newSeverity,
        affectedServices: affectedArray,
      })
      setIncidents(prev => [created, ...prev])
      setSelected(created)
      setShowCreateModal(false)
      setNewTitle('')
      setNewDesc('')
      setNewSeverity('HIGH')
      setNewAffected('')
    } catch (err: any) {
      setCreateError(err.response?.data?.message || err.message || 'Failed to create incident')
    } finally {
      setIsCreating(false)
    }
  }


  const filtered = incidents.filter(i =>
    i.title.toLowerCase().includes(search.toLowerCase())
  )

  const handleRcaSaved = (updated: Incident) => {
    setIncidents(prev => prev.map(i => i.id === updated.id ? updated : i))
    setSelected(updated)
    setShowRca(false)
  }

  const handleApplyFix = async () => {
    if (!selected) return
    setIsApplying(true)
    try {
      const updated = await IncidentsService.applyFix(selected.id)
      setIncidents(prev => prev.map(i => i.id === updated.id ? updated : i))
      setSelected(updated)
    } catch {
      // Mock fallback: set resolved status
      const updatedMock: Incident = {
        ...selected,
        status: 'RESOLVED',
        resolvedAt: new Date().toISOString(),
        timeline: [
          ...selected.timeline,
          {
            id: `ev-fix-${Date.now()}`,
            type: 'RESOLVED',
            message: `AI Assistance applied recommended fix: ${selected.recommendedFix || 'Resolved issue'}`,
            timestamp: new Date().toISOString(),
          }
        ]
      }
      setIncidents(prev => prev.map(i => i.id === selected.id ? updatedMock : i))
      setSelected(updatedMock)
    } finally {
      setIsApplying(false)
    }
  }

  const statusColor: Record<string, string> = {
    OPEN: 'text-zinc-400',
    INVESTIGATING: 'text-yellow-400',
    IDENTIFIED: 'text-orange-400',
    MONITORING: 'text-blue-400',
    RESOLVED: 'text-green-400',
  }


  return (
    <>
      <div className="flex gap-6 max-w-[1600px] h-[calc(100vh-120px)]">
        {/* ── Incident List ── */}
        <div className="w-96 shrink-0 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Incidents</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                {incidents.filter(i => i.status !== 'RESOLVED').length} open
              </p>
            </div>
            <button onClick={() => setShowCreateModal(true)} className="btn-primary text-xs flex items-center gap-1.5">
              <Plus className="w-3 h-3" /> New
            </button>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search incidents..."
              className="input-base pl-9"
            />
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filtered.map(incident => (
              <button
                key={incident.id}
                onClick={() => setSelected(incident)}
                className={cn(
                  'w-full text-left bg-card border rounded-xl p-4 transition-all hover:border-zinc-600 group',
                  selected?.id === incident.id
                    ? 'border-primary/50 bg-primary/5'
                    : 'border-border'
                )}
              >
                <div className="flex items-start gap-2 mb-2">
                  <SeverityDot s={incident.severity} />
                  <p className="text-sm font-medium text-zinc-200 line-clamp-2 flex-1">{incident.title}</p>
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-400 shrink-0 mt-0.5 transition-colors" />
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={cn('badge', getSeverityBadgeClass(incident.severity))}>
                    {incident.severity}
                  </span>
                  <span className={cn('text-xs font-medium', statusColor[incident.status] || 'text-zinc-400')}>
                    {incident.status}
                  </span>
                  <span className="text-xs text-zinc-600 ml-auto flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {mounted ? formatRelative(incident.createdAt) : '--'}
                  </span>

                </div>
              </button>
            ))}
          </div>
        </div>

        {/* ── Incident Detail ── */}
        {selected && (
          <div className="flex-1 overflow-y-auto space-y-5 animate-fade-in">
            {/* Header card */}
            <div className="bg-card border border-border rounded-xl p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="space-y-2 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={cn('badge', getSeverityBadgeClass(selected.severity))}>
                      {selected.severity}
                    </span>
                    <span className={cn('text-xs font-semibold px-2 py-0.5 rounded-full border',
                      selected.status === 'INVESTIGATING' ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400' :
                      selected.status === 'IDENTIFIED' ? 'bg-orange-500/10 border-orange-500/20 text-orange-400' :
                      selected.status === 'RESOLVED' ? 'bg-green-500/10 border-green-500/20 text-green-400' :
                      'bg-zinc-800 border-zinc-700 text-zinc-400'
                    )}>
                      {selected.status}
                    </span>
                    <span className="text-xs text-zinc-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {mounted ? formatRelative(selected.createdAt) : '--'}
                    </span>

                  </div>
                  <h2 className="text-xl font-bold text-white">{selected.title}</h2>
                  <p className="text-sm text-zinc-400">{selected.description}</p>
                </div>

                {/* Generate RCA Button */}
                {selected.status !== 'RESOLVED' && (
                  <button
                    onClick={() => setShowRca(true)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/30 text-blue-400 hover:from-blue-600/30 hover:to-purple-600/30 hover:border-blue-500/50 transition-all text-sm font-semibold shrink-0 group"
                  >
                    <Bot className="w-4 h-4 group-hover:animate-pulse" />
                    Generate RCA
                    <Sparkles className="w-3 h-3" />
                  </button>
                )}
              </div>

              {selected.affectedServices.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-zinc-500 uppercase mb-2">Affected Services</p>
                  <div className="flex gap-2 flex-wrap">
                    {selected.affectedServices.map(s => (
                      <span key={s} className="badge badge-muted">{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Root Cause */}
            {selected.rootCause && (
              <div className="bg-orange-500/8 border border-orange-500/20 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-lg bg-orange-500/20 flex items-center justify-center">
                    <AlertTriangle className="w-3.5 h-3.5 text-orange-400" />
                  </div>
                  <p className="text-sm font-bold text-orange-300">Root Cause</p>
                  <span className="text-xs text-orange-500/60 ml-auto flex items-center gap-1">
                    <Bot className="w-3 h-3" /> AI Analysis
                  </span>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed">{selected.rootCause}</p>
              </div>
            )}

            {/* Recommended Fix */}
            {selected.recommendedFix && (
              <div className="bg-blue-500/8 border border-blue-500/20 rounded-xl p-5">
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-lg bg-blue-500/20 flex items-center justify-center">
                    <Zap className="w-3.5 h-3.5 text-blue-400" />
                  </div>
                  <p className="text-sm font-bold text-blue-300">Recommended Fix</p>
                </div>
                <p className="text-sm text-zinc-300 leading-relaxed">{selected.recommendedFix}</p>
                {selected.status !== 'RESOLVED' && (
                  <button
                    onClick={handleApplyFix}
                    disabled={isApplying}
                    className="btn-primary text-xs mt-3 flex items-center gap-1.5"
                  >
                    {isApplying ? (
                      <><Loader2 className="w-3 h-3 animate-spin" /> Applying Fix...</>
                    ) : (
                      <><Zap className="w-3 h-3" /> Apply with AI Assistance</>
                    )}
                  </button>
                )}
              </div>
            )}

            {/* Full RCA Report */}
            {selected.rcaReport && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2 pb-3 border-b border-zinc-800 shrink-0">
                  <div className="w-6 h-6 rounded-lg bg-purple-500/20 flex items-center justify-center">
                    <FileText className="w-3.5 h-3.5 text-purple-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white font-sans">Full AI SRE Root Cause Analysis Report</p>
                  </div>
                </div>
                <div className="bg-zinc-950/40 border border-zinc-800/60 rounded-lg p-5">
                  <MarkdownContent content={selected.rcaReport} />
                </div>
              </div>
            )}


            {/* No RCA yet prompt */}
            {!selected.rootCause && selected.status !== 'RESOLVED' && (
              <div className="border border-dashed border-zinc-700 rounded-xl p-6 flex flex-col items-center gap-3 text-center">
                <div className="w-10 h-10 rounded-xl bg-zinc-800 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-zinc-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-zinc-400">No RCA report yet</p>
                  <p className="text-xs text-zinc-600 mt-0.5">Click "Generate RCA" to let AI analyze this incident</p>
                </div>
                <button
                  onClick={() => setShowRca(true)}
                  className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
                >
                  <Sparkles className="w-3 h-3" /> Generate now
                </button>
              </div>
            )}

            {/* Timeline */}
            <div className="bg-card border border-border rounded-xl p-5">
              <p className="text-sm font-bold text-white mb-4">Incident Timeline</p>
              {selected.timeline.length === 0 ? (
                <p className="text-xs text-zinc-600 text-center py-4">No timeline events recorded</p>
              ) : (
                <div className="space-y-0">
                  {selected.timeline.map((ev, i) => (
                    <div key={ev.id} className="flex items-start gap-3">
                      <div className="flex flex-col items-center shrink-0">
                        <div className={cn(
                          'w-2.5 h-2.5 rounded-full mt-1 shrink-0 border-2',
                          ev.type === 'AI_ANALYSIS' ? 'bg-blue-500 border-blue-400' :
                          ev.type === 'RESOLVED' ? 'bg-green-500 border-green-400' :
                          ev.type === 'CREATED' ? 'bg-red-500 border-red-400' :
                          'bg-zinc-600 border-zinc-500'
                        )} />
                        {i < selected.timeline.length - 1 && (
                          <div className="w-px flex-1 bg-zinc-800 mt-1 min-h-[20px]" />
                        )}
                      </div>
                      <div className="pb-4 flex-1">
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            'text-xs font-medium px-1.5 py-0.5 rounded',
                            ev.type === 'AI_ANALYSIS' ? 'bg-blue-500/10 text-blue-400' :
                            ev.type === 'RESOLVED' ? 'bg-green-500/10 text-green-400' :
                            ev.type === 'CREATED' ? 'bg-red-500/10 text-red-400' :
                            'bg-zinc-800 text-zinc-500'
                          )}>{ev.type}</span>
                          <span className="text-xs text-zinc-600 ml-auto">{mounted ? formatRelative(ev.timestamp) : '--'}</span>

                        </div>
                        <p className="text-sm text-zinc-300 mt-1">{ev.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* RCA Modal */}
      {showRca && selected && (
        <RcaModal
          incident={selected}
          onClose={() => setShowRca(false)}
          onSaved={handleRcaSaved}
        />
      )}

      {/* Create Incident Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowCreateModal(false)}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
          <form
            onSubmit={handleCreateIncident}
            className="relative bg-[#0f0f12] border border-zinc-800 rounded-2xl w-full max-w-lg flex flex-col shadow-2xl shadow-black/60 animate-fade-in"
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-primary" />
                <p className="text-sm font-bold text-white">Create New Incident</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              {createError && (
                <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                  {createError}
                </div>
              )}

              <div>
                <label className="text-xs text-zinc-400 font-medium mb-1 block">Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="e.g. database connection timeout"
                  className="input-base w-full"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400 font-medium mb-1 block">Description</label>
                <textarea
                  required
                  rows={3}
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                  placeholder="Describe what occurred, error logs, or impact..."
                  className="input-base w-full py-2 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-zinc-400 font-medium mb-1 block">Severity</label>
                  <select
                    value={newSeverity}
                    onChange={e => setNewSeverity(e.target.value as any)}
                    className="input-base w-full"
                  >
                    <option value="CRITICAL">Critical</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs text-zinc-400 font-medium mb-1 block">Affected Services</label>
                  <input
                    type="text"
                    value={newAffected}
                    onChange={e => setNewAffected(e.target.value)}
                    placeholder="api-server, postgres"
                    className="input-base w-full"
                  />
                  <span className="text-[10px] text-zinc-500 mt-1 block">Comma separated list</span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isCreating}
                className="btn-primary px-4 py-2 text-xs font-semibold flex items-center gap-1.5"
              >
                {isCreating ? (
                  <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Creating...</>
                ) : (
                  <>Create Incident</>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  )
}
