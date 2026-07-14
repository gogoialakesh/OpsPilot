'use client'

import { Shield, Search, Download, Filter, Loader2 } from 'lucide-react'
import { formatRelative } from '@/lib/utils'
import { useState, useEffect } from 'react'
import { AuditService } from '@/services/api-service'

const actionColors: Record<string, string> = {
  LOGIN: 'badge-info',
  DEPLOYMENT_TRIGGERED: 'badge-success',
  CONTAINER_RESTARTED: 'badge-warning',
  AI_QUERY: 'badge-info',
  ALERT_RULE_CREATED: 'badge-warning',
  USER_INVITED: 'badge-success',
  INTEGRATION_CONNECTED: 'badge-success',
  SETTINGS_UPDATED: 'badge-muted',
}

export default function AuditPage() {
  const [search, setSearch] = useState('')
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    AuditService.getLogs()
      .then(setLogs)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const filtered = logs.filter(l =>
    (l.action || '').toLowerCase().includes(search.toLowerCase()) ||
    (l.resource || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Audit Logs</h2>
          <p className="text-sm text-zinc-500 mt-0.5">Complete action history · {logs.length} events</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-secondary text-xs flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /> Export</button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search audit logs..." className="input-base pl-9" />
        </div>
        <button className="btn-secondary text-xs flex items-center gap-1.5"><Filter className="w-3.5 h-3.5" /> Filter</button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="data-table">
            <thead><tr><th>Action</th><th>Resource</th><th>User</th><th>IP Address</th><th>Timestamp</th></tr></thead>
            <tbody>
              {filtered.map(log => (
                <tr key={log.id}>
                  <td>
                    <span className={`badge ${actionColors[log.action] ?? 'badge-muted'}`}>{log.action.replace(/_/g, ' ')}</span>
                  </td>
                  <td>
                    <div>
                      <p className="text-xs font-medium text-zinc-200">{log.resource}</p>
                      {log.resourceId && <p className="text-xs text-zinc-500 font-mono">{log.resourceId}</p>}
                    </div>
                  </td>
                  <td>
                    <div className="flex items-center gap-2">
                      {log.user?.avatar ? (
                        <img src={log.user.avatar} className="w-5 h-5 rounded-full" alt="" />
                      ) : (
                        <div className="w-5 h-5 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                          <span className="text-xs font-bold text-white">{(log.user?.name || log.user?.email || 'A')[0].toUpperCase()}</span>
                        </div>
                      )}
                      <span className="text-xs text-zinc-300">{log.user?.name || log.user?.email || 'System'}</span>
                    </div>
                  </td>
                  <td><span className="text-xs font-mono text-zinc-400">{log.ipAddress || '—'}</span></td>
                  <td><span className="text-xs text-zinc-500">{formatRelative(log.timestamp)}</span></td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center text-xs text-zinc-500 py-6">
                    No audit logs found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
