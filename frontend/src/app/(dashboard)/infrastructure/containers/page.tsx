'use client'

import { useState, useEffect } from 'react'
import { Search, RotateCcw, Square, Play, MoreHorizontal, Box, Loader2 } from 'lucide-react'
import { cn, formatBytes, getStatusDotClass, getStatusColor } from '@/lib/utils'
import { InfrastructureService } from '@/services/api-service'
import type { Container } from '@/types'

export default function ContainersPage() {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [containers, setContainers] = useState<Container[]>([])
  const [restartingId, setRestartingId] = useState<string | null>(null)

  const loadContainers = () => {
    InfrastructureService.getContainers().then(setContainers)
  }

  useEffect(() => {
    loadContainers()
  }, [])

  const handleRestart = async (id: string) => {
    setRestartingId(id)
    // Optimistically update container status to restarting
    setContainers(prev => prev.map(c => c.id === id ? { ...c, status: 'RESTARTING' } : c))
    await InfrastructureService.restartContainer(id)
    // Reload state after 1.5 seconds to simulate container booting back up
    setTimeout(() => {
      setRestartingId(null)
      loadContainers()
    }, 1500)
  }

  const filtered = containers.filter(c => {
    const matchSearch = c.name.toLowerCase().includes(search.toLowerCase()) || c.image.toLowerCase().includes(search.toLowerCase())
    return matchSearch && (filter === 'ALL' || c.status === filter)
  })

  return (
    <div className="space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Docker Containers</h2>
          <p className="text-sm text-zinc-500 mt-0.5">{containers.filter(c => c.status === 'RUNNING').length} running · {containers.length} total</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search containers..." className="input-base pl-9" />
        </div>
        <div className="flex items-center gap-1 bg-zinc-900 border border-border rounded-lg p-1">
          {['ALL','RUNNING','STOPPED','RESTARTING'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={cn('px-3 py-1 text-xs font-medium rounded-md transition-all', filter === f ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300')}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(c => (
          <div key={c.id} className="bg-card border border-border rounded-xl p-4 hover:border-zinc-600 transition-all group">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/20 flex items-center justify-center">
                  <Box className="w-4 h-4 text-cyan-400" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{c.name}</p>
                  <p className="text-xs text-zinc-500 font-mono">{c.image}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className={cn('pulse-dot', getStatusDotClass(c.status))} />
                <span className={cn('text-xs font-medium', getStatusColor(c.status))}>{c.status}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <p className="text-xs text-zinc-500 mb-1">CPU</p>
                <div className="flex items-center gap-1.5">
                  <div className="flex-1 h-1 bg-zinc-800 rounded-full"><div className="h-full bg-orange-500 rounded-full" style={{ width: `${Math.min(c.cpu * 5, 100)}%` }} /></div>
                  <span className="text-xs text-zinc-300">{c.cpu.toFixed(1)}%</span>
                </div>
              </div>
              <div>
                <p className="text-xs text-zinc-500 mb-1">Memory</p>
                <div className="flex items-center gap-1.5">
                  <div className="flex-1 h-1 bg-zinc-800 rounded-full"><div className="h-full bg-purple-500 rounded-full" style={{ width: `${(c.memory / c.memoryLimit) * 100}%` }} /></div>
                  <span className="text-xs text-zinc-300">{formatBytes(c.memory * 1024 * 1024, 0)}</span>
                </div>
              </div>
            </div>

            {c.ports.length > 0 && (
              <div className="flex gap-1 flex-wrap mb-3">
                {c.ports.map(p => <span key={p} className="badge badge-info font-mono">{p}</span>)}
              </div>
            )}

            {c.restartCount > 0 && (
              <p className="text-xs text-yellow-400 mb-2">⚠ Restarted {c.restartCount} times</p>
            )}

            <div className="flex items-center gap-1.5 pt-2 border-t border-zinc-800/50 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => handleRestart(c.id)}
                disabled={restartingId === c.id}
                className="btn-ghost flex items-center gap-1 text-xs py-1 px-2 disabled:opacity-50"
              >
                {restartingId === c.id ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <RotateCcw className="w-3 h-3" />
                )}
                Restart
              </button>
              <button className="btn-ghost flex items-center gap-1 text-xs py-1 px-2">
                <Square className="w-3 h-3" /> Stop
              </button>
              <button className="btn-ghost flex items-center gap-1 text-xs py-1 px-2 ml-auto">
                <MoreHorizontal className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
