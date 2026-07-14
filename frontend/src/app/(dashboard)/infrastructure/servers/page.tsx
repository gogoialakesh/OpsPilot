'use client'

import { useState, useEffect } from 'react'
import { Server, Search, Plus, RefreshCw, MoreHorizontal, X, Copy, Check, Terminal, Shield, Info } from 'lucide-react'
import { cn, formatDuration, getStatusDotClass, getStatusColor } from '@/lib/utils'
import { InfrastructureService } from '@/services/api-service'
import type { Server as ServerType } from '@/types'
import { API_URL } from '@/lib/api'

const StatusBadge = ({ status }: { status: ServerType['status'] }) => (
  <div className="flex items-center gap-1.5">
    <span className={cn('pulse-dot', getStatusDotClass(status))} />
    <span className={cn('text-xs font-medium', getStatusColor(status))}>{status}</span>
  </div>
)

const UsageBar = ({ value, max = 100, color }: { value: number; max?: number; color: string }) => {
  const pct = Math.round((value / max) * 100)
  return (
    <div className="flex items-center gap-2 min-w-[80px]">
      <div className="flex-1 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: pct > 85 ? '#ef4444' : pct > 70 ? '#eab308' : color }} />
      </div>
      <span className="text-xs text-zinc-400 w-8 text-right">{pct}%</span>
    </div>
  )
}

export default function ServersPage() {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<string>('ALL')
  const [servers, setServers] = useState<ServerType[]>([])
  const [loading, setLoading] = useState(true)

  // Add Server Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [modalTab, setModalTab] = useState<'ssh' | 'agent'>('ssh')
  const [newServerName, setNewServerName] = useState('')
  const [newServerHost, setNewServerHost] = useState('')
  const [newServerPort, setNewServerPort] = useState(22)
  const [newServerRegion, setNewServerRegion] = useState('us-east-1')
  const [newServerTags, setNewServerTags] = useState('')
  const [sshUser, setSshUser] = useState('root')
  const [sshPassword, setSshPassword] = useState('')
  
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')

  const loadServers = () => {
    setLoading(true)
    InfrastructureService.getServers()
      .then(setServers)
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    loadServers()
  }, [])

  const handleCopyCommand = () => {
    navigator.clipboard.writeText(agentCommand)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleAddServerSSH = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newServerName || !newServerHost) {
      setErrorMsg('Server name and host IP are required')
      return
    }
    setErrorMsg('')
    setSuccessMsg('')
    setIsSubmitting(true)

    try {
      const tagsArray = newServerTags ? newServerTags.split(',').map(t => t.trim()).filter(Boolean) : []
      await InfrastructureService.addServer({
        name: newServerName,
        host: newServerHost,
        port: Number(newServerPort),
        region: newServerRegion,
        tags: tagsArray,
      })
      
      setSuccessMsg('Server added successfully via simple SSH Authentication!')
      loadServers()
      setTimeout(() => {
        setIsAddModalOpen(false)
        resetForm()
      }, 1500)
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to add server')
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setNewServerName('')
    setNewServerHost('')
    setNewServerPort(22)
    setNewServerRegion('us-east-1')
    setNewServerTags('')
    setSshUser('root')
    setSshPassword('')
    setErrorMsg('')
    setSuccessMsg('')
  }

  // Extract orgId from JWT token to generate dynamic installer command
  const getOrgIdFromToken = () => {
    if (typeof window === 'undefined') return ''
    const token = localStorage.getItem('token')
    if (!token) return ''
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      return payload.orgId || ''
    } catch {
      return ''
    }
  }

  const orgId = getOrgIdFromToken()
  const agentCommand = `curl -fsSL ${API_URL}/api/infrastructure/install-agent.sh | bash -s -- --token ${orgId || 'your_org_token'} --name "${newServerName || 'my-server'}"`

  const filtered = servers.filter((s) => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) || s.host.includes(search) || s.region.includes(search)
    const matchFilter = filter === 'ALL' || s.status === filter
    return matchSearch && matchFilter
  })

  return (
    <div className="space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Servers</h2>
          <p className="text-sm text-zinc-500 mt-0.5">{servers.filter(s => s.status === 'ONLINE').length} online · {servers.length} total</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={loadServers} className="btn-secondary flex items-center gap-1.5 text-xs"><RefreshCw className="w-3.5 h-3.5" /> Refresh</button>
          <button onClick={() => setIsAddModalOpen(true)} className="btn-primary flex items-center gap-1.5 text-xs"><Plus className="w-3.5 h-3.5" /> Add Server</button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: 'Online', value: servers.filter(s=>s.status==='ONLINE').length, color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' },
          { label: 'Warning', value: servers.filter(s=>s.status==='WARNING').length, color: 'text-yellow-400', bg: 'bg-yellow-500/10 border-yellow-500/20' },
          { label: 'Offline', value: servers.filter(s=>s.status==='OFFLINE').length, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
          { label: 'Maintenance', value: servers.filter(s=>s.status==='MAINTENANCE').length, color: 'text-blue-400', bg: 'bg-blue-500/10 border-blue-500/20' },
        ].map(c => (
          <div key={c.label} className={cn('rounded-xl border p-4', c.bg)}>
            <p className={cn('text-2xl font-bold', c.color)}>{c.value}</p>
            <p className={cn('text-xs font-medium', c.color)}>{c.label}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search servers..." className="input-base pl-9" />
        </div>
        <div className="flex items-center gap-1 bg-zinc-900 border border-border rounded-lg p-1">
          {['ALL','ONLINE','WARNING','OFFLINE'].map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={cn('px-3 py-1 text-xs font-medium rounded-md transition-all', filter === f ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300')}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th>Server</th><th>Status</th><th>OS / Region</th><th>CPU</th><th>Memory</th><th>Disk</th><th>Uptime</th><th>Tags</th><th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((server) => (
              <tr key={server.id}>
                <td>
                  <div>
                    <p className="font-medium text-white">{server.name}</p>
                    <p className="text-xs text-zinc-500 font-mono">{server.host}</p>
                  </div>
                </td>
                <td><StatusBadge status={server.status} /></td>
                <td>
                  <div>
                    <p className="text-xs">{server.os}</p>
                    <p className="text-xs text-zinc-500">{server.region}</p>
                  </div>
                </td>
                <td><UsageBar value={server.cpu} color="#f97316" /></td>
                <td><UsageBar value={server.ram} max={server.ramTotal} color="#a855f7" /></td>
                <td><UsageBar value={server.disk} max={server.diskTotal} color="#06b6d4" /></td>
                <td className="text-xs text-zinc-400">{server.uptime ? formatDuration(server.uptime) : '—'}</td>
                <td>
                  <div className="flex gap-1 flex-wrap">
                    {server.tags.map(t => <span key={t} className="badge badge-muted">{t}</span>)}
                  </div>
                </td>
                <td>
                  <button className="p-1 rounded hover:bg-zinc-700/50 text-zinc-500 hover:text-zinc-300 transition-colors">
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Glassmorphic Add Server Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-blue-500" />
                <h3 className="text-base font-bold text-white">Add New Server</h3>
              </div>
              <button onClick={() => { setIsAddModalOpen(false); resetForm(); }} className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 transition-all">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-zinc-800 p-2 gap-1 bg-zinc-900/50">
              <button
                onClick={() => setModalTab('ssh')}
                className={cn('flex-1 py-2 text-xs font-semibold rounded-lg transition-all', modalTab === 'ssh' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300')}
              >
                Simple SSH Auth
              </button>
              <button
                onClick={() => setModalTab('agent')}
                className={cn('flex-1 py-2 text-xs font-semibold rounded-lg transition-all', modalTab === 'agent' ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-300')}
              >
                One-Click Agent Install
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6">
              {/* Messages */}
              {errorMsg && (
                <div className="flex items-center gap-2 text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3 mb-4">
                  <Info className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
              {successMsg && (
                <div className="flex items-center gap-2 text-xs text-green-400 bg-green-500/10 border border-green-500/20 rounded-xl px-4 py-3 mb-4">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {modalTab === 'ssh' ? (
                <form onSubmit={handleAddServerSSH} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Server Name</label>
                    <input
                      type="text"
                      placeholder="e.g. prod-web-01"
                      value={newServerName}
                      onChange={e => setNewServerName(e.target.value)}
                      className="input-base text-xs"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2">
                      <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Host IP / Domain</label>
                      <input
                        type="text"
                        placeholder="e.g. 192.168.1.50"
                        value={newServerHost}
                        onChange={e => setNewServerHost(e.target.value)}
                        className="input-base text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Port</label>
                      <input
                        type="number"
                        placeholder="22"
                        value={newServerPort}
                        onChange={e => setNewServerPort(Number(e.target.value))}
                        className="input-base text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1.5">SSH Username</label>
                      <input
                        type="text"
                        value={sshUser}
                        onChange={e => setSshUser(e.target.value)}
                        className="input-base text-xs"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1.5">SSH Password / Private Key Pass</label>
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={sshPassword}
                        onChange={e => setSshPassword(e.target.value)}
                        className="input-base text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Region</label>
                      <input
                        type="text"
                        placeholder="us-east-1"
                        value={newServerRegion}
                        onChange={e => setNewServerRegion(e.target.value)}
                        className="input-base text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Tags (comma separated)</label>
                      <input
                        type="text"
                        placeholder="prod, frontend"
                        value={newServerTags}
                        onChange={e => setNewServerTags(e.target.value)}
                        className="input-base text-xs"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-zinc-800 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => { setIsAddModalOpen(false); resetForm(); }}
                      className="btn-secondary text-xs py-2 px-4"
                      disabled={isSubmitting}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          Connecting...
                        </>
                      ) : (
                        <>
                          <Shield className="w-3.5 h-3.5" />
                          Authenticate & Connect
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 bg-blue-500/5 border border-blue-500/10 rounded-xl flex gap-3">
                    <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-zinc-400 leading-relaxed">
                      To connect your server automatically, execute the command below. It gathers metrics and registers your host securely.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-400 mb-1.5">Optional Server Name (Pre-fill)</label>
                    <input
                      type="text"
                      placeholder="e.g. staging-server"
                      value={newServerName}
                      onChange={e => setNewServerName(e.target.value)}
                      className="input-base text-xs"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-zinc-400">Installation Command</label>
                    <div className="flex items-stretch rounded-xl overflow-hidden border border-zinc-800 bg-zinc-900">
                      <div className="flex-1 p-3 font-mono text-[10px] text-zinc-300 select-all overflow-x-auto whitespace-nowrap">
                        {agentCommand}
                      </div>
                      <button
                        onClick={handleCopyCommand}
                        className="bg-zinc-800 hover:bg-zinc-700 transition-all border-l border-zinc-800 px-3 flex items-center justify-center shrink-0"
                        title="Copy command"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5 text-zinc-400" />}
                      </button>
                    </div>
                  </div>

                  <div className="p-4 border border-zinc-800/80 rounded-xl bg-zinc-950 flex flex-col gap-2">
                    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">How to install:</span>
                    <ol className="list-decimal list-inside text-[11px] text-zinc-400 space-y-1">
                      <li>Log into your destination server via terminal.</li>
                      <li>Paste the copied command above and run it.</li>
                      <li>The server will automatically register and start streaming live metrics here.</li>
                    </ol>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
