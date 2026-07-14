'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  Bell, AlertCircle, AlertTriangle, Info, Check, X,
  MoreHorizontal, Plus, ToggleLeft, ToggleRight, Trash2, Edit2
} from 'lucide-react'
import { cn, formatRelative } from '@/lib/utils'
import { AlertsService } from '@/services/api-service'
import type { Alert, AlertRule, AlertSeverity } from '@/types'

const severityConfig = {
  CRITICAL: { icon: AlertCircle, cls: 'text-red-400 bg-red-500/10 border-red-500/20', dot: 'bg-red-500', label: 'Critical' },
  WARNING: { icon: AlertTriangle, cls: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20', dot: 'bg-yellow-500', label: 'Warning' },
  INFO: { icon: Info, cls: 'text-blue-400 bg-blue-500/10 border-blue-500/20', dot: 'bg-blue-500', label: 'Info' },
}

export default function AlertsPage() {
  const router = useRouter()
  const [viewTab, setViewTab] = useState<'alerts' | 'rules'>('alerts')
  const [filter, setFilter] = useState<string>('ALL')
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [rules, setRules] = useState<AlertRule[]>([])

  // Modal Rules CRUD State
  const [showModal, setShowModal] = useState(false)
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null)
  
  // Dropdown menu state
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)
  
  // Rule Form State
  const [name, setName] = useState('')
  const [metric, setMetric] = useState('cpu_utilization')
  const [condition, setCondition] = useState<'GT' | 'LT' | 'EQ' | 'GTE' | 'LTE'>('GT')
  const [threshold, setThreshold] = useState(85)
  const [severity, setSeverity] = useState<AlertSeverity>('CRITICAL')
  const [channels, setChannels] = useState<string[]>(['slack'])

  useEffect(() => {
    AlertsService.getAlerts().then(setAlerts).catch(() => {})
    AlertsService.getRules().then(setRules).catch(() => {
      // Setup default mock rules if API fails
      setRules([
        { id: 'rule-1', name: 'High DB CPU Utilization', metric: 'db_cpu_utilization', condition: 'GT', threshold: 85, severity: 'CRITICAL', enabled: true, channels: ['slack', 'pagerduty'] },
        { id: 'rule-2', name: 'API Latency Threshold', metric: 'api_latency_ms', condition: 'GT', threshold: 500, severity: 'WARNING', enabled: true, channels: ['slack'] },
        { id: 'rule-3', name: 'Low Available Disk Space', metric: 'disk_space_percent', condition: 'LT', threshold: 15, severity: 'WARNING', enabled: false, channels: ['email'] },
      ])
    })
  }, [])

  const handleResolve = async (id: string) => {
    try {
      await AlertsService.resolveAlert(id)
      setAlerts(prev => prev.map(a => a.id === id ? { ...a, status: 'RESOLVED', resolvedAt: new Date().toISOString() } : a))
    } catch (err) {}
  }

  const openCreateModal = () => {
    setEditingRule(null)
    setName('')
    setMetric('cpu_utilization')
    setCondition('GT')
    setThreshold(80)
    setSeverity('CRITICAL')
    setChannels(['slack'])
    setShowModal(true)
  }

  const openEditModal = (rule: AlertRule) => {
    setEditingRule(rule)
    setName(rule.name)
    setMetric(rule.metric)
    setCondition(rule.condition)
    setThreshold(rule.threshold)
    setSeverity(rule.severity)
    setChannels(rule.channels)
    setShowModal(true)
  }

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault()
    const payload = { name, metric, condition, threshold, severity, channels }

    try {
      if (editingRule) {
        const updated = await AlertsService.updateRule(editingRule.id, payload)
        setRules(prev => prev.map(r => r.id === editingRule.id ? updated : r))
      } else {
        const created = await AlertsService.createRule(payload)
        setRules(prev => [created, ...prev])
      }
    } catch {
      // Mock fallback update/save
      const mockResult: AlertRule = {
        id: editingRule ? editingRule.id : `rule-mock-${Date.now()}`,
        name,
        metric,
        condition,
        threshold,
        severity,
        enabled: editingRule ? editingRule.enabled : true,
        channels
      }
      if (editingRule) {
        setRules(prev => prev.map(r => r.id === editingRule.id ? mockResult : r))
      } else {
        setRules(prev => [mockResult, ...prev])
      }
    }
    setShowModal(false)
  }

  const toggleRuleEnabled = async (rule: AlertRule) => {
    const nextVal = !rule.enabled
    // Optimistic UI update
    setRules(prev => prev.map(r => r.id === rule.id ? { ...r, enabled: nextVal } : r))
    try {
      await AlertsService.updateRule(rule.id, { enabled: nextVal })
    } catch {}
  }

  const handleDeleteRule = async (id: string) => {
    setRules(prev => prev.filter(r => r.id !== id))
    try {
      await AlertsService.deleteRule(id)
    } catch {}
  }

  const filteredAlerts = alerts.filter(a => filter === 'ALL' || a.severity === filter || a.status === filter)
  const firing = alerts.filter(a => a.status === 'FIRING')
  const resolved = alerts.filter(a => a.status === 'RESOLVED')

  return (
    <div className="space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Alert Center</h2>
          <p className="text-sm text-zinc-500 mt-0.5">{firing.length} firing · {resolved.length} resolved</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setViewTab('alerts')}
            className={cn('px-4 py-2 rounded-lg text-xs font-semibold', viewTab === 'alerts' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300')}
          >
            Live Alerts
          </button>
          <button
            onClick={() => setViewTab('rules')}
            className={cn('px-4 py-2 rounded-lg text-xs font-semibold', viewTab === 'rules' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300')}
          >
            Alerting Rules
          </button>
          {viewTab === 'rules' && (
            <button onClick={openCreateModal} className="btn-primary flex items-center gap-1.5 text-xs">
              <Plus className="w-3.5 h-3.5" /> Create Rule
            </button>
          )}
        </div>
      </div>

      {viewTab === 'alerts' ? (
        <>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Critical Alerts', count: alerts.filter(a => a.severity === 'CRITICAL' && a.status === 'FIRING').length, color: 'text-red-400 bg-red-500/10 border-red-500/20' },
              { label: 'Warning Alerts', count: alerts.filter(a => a.severity === 'WARNING' && a.status === 'FIRING').length, color: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20' },
              { label: 'Resolved (24h)', count: resolved.length, color: 'text-green-400 bg-green-500/10 border-green-500/20' },
            ].map(c => (
              <div key={c.label} className={cn('rounded-xl border p-4', c.color.split(' ').slice(1).join(' '))}>
                <p className="text-3xl font-bold">{c.count}</p>
                <p className={cn('text-sm font-medium', c.color.split(' ')[0])}>{c.label}</p>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-zinc-900 border border-border rounded-lg p-1 w-fit">
            {['ALL', 'FIRING', 'RESOLVED', 'CRITICAL', 'WARNING', 'INFO'].map(f => (
              <button key={f} onClick={() => setFilter(f)} className={cn('px-3 py-1 text-xs font-medium rounded-md transition-all', filter === f ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300')}>
                {f}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredAlerts.map(alert => {
              const cfg = severityConfig[alert.severity] || severityConfig.INFO
              const Icon = cfg.icon
              return (
                <div key={alert.id} className={cn('bg-card border rounded-xl p-4 flex items-start gap-4 hover:border-zinc-600 transition-all group', alert.status === 'RESOLVED' ? 'opacity-60 border-border' : 'border-border')}>
                  <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center border shrink-0', cfg.cls)}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-white">{alert.title}</p>
                        <p className="text-xs text-zinc-400 mt-0.5">{alert.message}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={cn('badge', alert.status === 'FIRING' ? 'badge-critical' : 'badge-success')}>
                          {alert.status === 'FIRING' ? '● FIRING' : '✓ RESOLVED'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      {alert.source && <span className="text-xs text-zinc-500">via {alert.source}</span>}
                      {alert.resource && <span className="badge badge-muted">{alert.resource}</span>}
                      {alert.value !== undefined && <span className="text-xs text-zinc-400">{alert.value} / {alert.threshold}</span>}
                      <span className="text-xs text-zinc-600 ml-auto">{formatRelative(alert.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 relative">
                    {alert.status === 'FIRING' && (
                      <button
                        onClick={() => handleResolve(alert.id)}
                        title="Resolve Alert"
                        className="p-1.5 rounded-lg bg-green-500/15 border border-green-500/20 text-green-400 hover:bg-green-500/25 transition-all"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => setActiveMenuId(activeMenuId === alert.id ? null : alert.id)}
                      className="p-1.5 rounded-lg hover:bg-zinc-700/50 text-zinc-400 hover:text-zinc-250 transition-colors"
                    >
                      <MoreHorizontal className="w-3.5 h-3.5" />
                    </button>

                    {activeMenuId === alert.id && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setActiveMenuId(null)} />
                        <div className="absolute right-0 top-8 w-44 rounded-xl border border-zinc-800 bg-[#0f0f12] shadow-xl z-20 overflow-hidden p-1">
                          {alert.status === 'FIRING' && (
                            <button
                              onClick={() => {
                                handleResolve(alert.id)
                                setActiveMenuId(null)
                              }}
                              className="w-full text-left px-3 py-2 text-xs text-green-400 hover:bg-zinc-800 rounded-lg transition-colors flex items-center gap-2"
                            >
                              <Check className="w-3.5 h-3.5" /> Resolve Alert
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setActiveMenuId(null)
                              router.push(`/ai?query=${encodeURIComponent(`Analyze the firing alert: ${alert.title} - ${alert.message}`)}`)
                            }}
                            className="w-full text-left px-3 py-2 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors flex items-center gap-2"
                          >
                            <Bell className="w-3.5 h-3.5 text-blue-400" /> Investigate with AI
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      ) : (
        /* RULES TAB */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rules.map(rule => (
            <div key={rule.id} className="bg-card border border-border rounded-xl p-5 space-y-4 flex flex-col justify-between hover:border-zinc-700 transition-all">
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <span className={cn(
                    'badge text-[10px] py-0.5 px-2 rounded-full font-bold uppercase',
                    rule.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                    rule.severity === 'WARNING' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                    'bg-blue-500/10 text-blue-400 border border-blue-500/20'
                  )}>
                    {rule.severity}
                  </span>
                  
                  <button
                    onClick={() => toggleRuleEnabled(rule)}
                    className="text-zinc-400 hover:text-white transition-colors"
                  >
                    {rule.enabled ? <ToggleRight className="w-6 h-6 text-green-400" /> : <ToggleLeft className="w-6 h-6 text-zinc-600" />}
                  </button>
                </div>
                
                <h3 className="text-sm font-bold text-white leading-snug">{rule.name}</h3>
                <p className="text-xs font-mono text-zinc-400 bg-zinc-950 p-1.5 rounded w-fit">
                  {rule.metric} {rule.condition === 'GT' ? '>' : rule.condition === 'LT' ? '<' : rule.condition === 'GTE' ? '>=' : rule.condition === 'LTE' ? '<=' : '='} {rule.threshold}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-zinc-800/80 pt-3 mt-2 shrink-0">
                <div className="flex gap-1.5">
                  {rule.channels.map(ch => (
                    <span key={ch} className="badge badge-muted text-[10px] lowercase px-2 py-0">{ch}</span>
                  ))}
                </div>
                
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(rule)}
                    className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDeleteRule(rule.id)}
                    className="p-1 rounded hover:bg-zinc-850 text-red-500/70 hover:text-red-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE & EDIT RULE MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-[#0c0c0e] border border-zinc-800 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-base font-bold text-white mb-4">
              {editingRule ? 'Edit Alerting Rule' : 'Create Alerting Rule'}
            </h3>
            
            <form onSubmit={handleSaveRule} className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400 font-bold block mb-1">Rule Name</label>
                <input
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. API Error Spike"
                  className="input-base text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-zinc-400 font-bold block mb-1">Metric Key</label>
                  <select
                    value={metric}
                    onChange={e => setMetric(e.target.value)}
                    className="input-base text-sm"
                  >
                    <option value="cpu_utilization">CPU Usage %</option>
                    <option value="memory_utilization">Memory %</option>
                    <option value="api_latency_ms">Latency ms</option>
                    <option value="disk_space_percent">Disk Space %</option>
                    <option value="error_rate_5m">Error Rate (5m)</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-zinc-400 font-bold block mb-1">Condition</label>
                  <select
                    value={condition}
                    onChange={e => setCondition(e.target.value as any)}
                    className="input-base text-sm"
                  >
                    <option value="GT">&gt;</option>
                    <option value="LT">&lt;</option>
                    <option value="GTE">&gt;=</option>
                    <option value="LTE">&lt;=</option>
                    <option value="EQ">=</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-zinc-400 font-bold block mb-1">Threshold</label>
                  <input
                    required
                    type="number"
                    value={threshold}
                    onChange={e => setThreshold(Number(e.target.value))}
                    className="input-base text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-zinc-400 font-bold block mb-1">Severity</label>
                  <select
                    value={severity}
                    onChange={e => setSeverity(e.target.value as any)}
                    className="input-base text-sm"
                  >
                    <option value="CRITICAL">Critical</option>
                    <option value="WARNING">Warning</option>
                    <option value="INFO">Info</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs text-zinc-400 font-bold block mb-1">Alerting Channels</label>
                <div className="flex gap-2">
                  {['slack', 'email', 'pagerduty'].map(ch => (
                    <button
                      type="button"
                      key={ch}
                      onClick={() => setChannels(prev => prev.includes(ch) ? prev.filter(c => c !== ch) : [...prev, ch])}
                      className={cn(
                        'px-2.5 py-1 rounded border text-xs font-semibold uppercase',
                        channels.includes(ch) ? 'bg-primary/10 border-primary/50 text-primary' : 'bg-zinc-900 border-zinc-800 text-zinc-500'
                      )}
                    >
                      {ch}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-zinc-850">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-zinc-900 border border-zinc-800 text-zinc-400 hover:bg-zinc-800 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary px-4 py-2 text-xs font-semibold"
                >
                  Save Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
