'use client'

import { useState, useEffect } from 'react'
import { Activity, Cpu, MemoryStick, HardDrive, Network, Database, Timer, Layers } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { generateMockTimeSeries } from '@/lib/utils'
import { MonitoringService } from '@/services/api-service'

const METRICS = [
  { key: 'cpu', label: 'CPU Usage', unit: '%', icon: Cpu, color: '#f97316', min: 0, max: 100 },
  { key: 'ram', label: 'Memory', unit: '%', icon: MemoryStick, color: '#a855f7', min: 0, max: 100 },
  { key: 'disk', label: 'Disk I/O', unit: 'MB/s', icon: HardDrive, color: '#06b6d4', min: 0, max: 500 },
  { key: 'network', label: 'Network', unit: 'Mbps', icon: Network, color: '#22c55e', min: 0, max: 1000 },
  { key: 'api', label: 'API Latency', unit: 'ms', icon: Timer, color: '#3b82f6', min: 10, max: 300 },
  { key: 'db', label: 'DB Latency', unit: 'ms', icon: Database, color: '#ec4899', min: 1, max: 100 },
  { key: 'queue', label: 'Queue Length', unit: '', icon: Layers, color: '#eab308', min: 0, max: 500 },
  { key: 'rps', label: 'Req/sec', unit: 'rps', icon: Activity, color: '#8b5cf6', min: 0, max: 5000 },
]

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-lg p-2.5 shadow-xl">
      <p className="text-xs text-zinc-400 mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} style={{ color: p.color }} className="text-xs font-medium">{p.value?.toFixed(1)}</p>
      ))}
    </div>
  )
}

function MetricChart({ metric, data }: { metric: typeof METRICS[0]; data: { time: string; value: number }[] }) {
  const latest = data[data.length - 1]?.value ?? 0
  const Icon = metric.icon

  return (
    <div className="bg-card border border-border rounded-xl p-4 hover:border-zinc-600 transition-all">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${metric.color}20`, border: `1px solid ${metric.color}30` }}>
            <Icon className="w-3.5 h-3.5" style={{ color: metric.color }} />
          </div>
          <p className="text-sm font-semibold text-white">{metric.label}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-white">{latest.toFixed(1)}</p>
          <p className="text-xs text-zinc-500">{metric.unit}</p>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={80}>
        <AreaChart data={data} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`grad-${metric.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={metric.color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={metric.color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="time" hide />
          <YAxis hide domain={[metric.min, metric.max]} />
          <Tooltip content={<CustomTooltip />} />
          <Area type="monotone" dataKey="value" stroke={metric.color} strokeWidth={2} fill={`url(#grad-${metric.key})`} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function MonitoringPage() {
  const [data, setData] = useState(() => Object.fromEntries(
    METRICS.map(m => [m.key, generateMockTimeSeries(30, m.min, m.max)])
  ))
  const [refreshCount, setRefreshCount] = useState(0)
  const [processes, setProcesses] = useState<any[]>([])

  const loadProcesses = () => {
    MonitoringService.getTopProcesses().then(setProcesses)
  }

  useEffect(() => {
    loadProcesses()
    const interval = setInterval(() => {
      loadProcesses()
      setData(prev => Object.fromEntries(
        METRICS.map(m => [m.key, [...prev[m.key].slice(1), { time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }), value: Math.max(m.min, Math.min(m.max, (prev[m.key][prev[m.key].length-1]?.value ?? 50) + (Math.random() - 0.5) * (m.max - m.min) * 0.1)) }]])
      ))
      setRefreshCount(c => c + 1)
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Real-time Monitoring</h2>
          <p className="text-sm text-zinc-500 mt-0.5">Live metrics · Auto-refresh every 2s · {refreshCount} updates</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-1.5 animate-pulse">
          <span className="w-1.5 h-1.5 rounded-full bg-green-400" /> Live
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {METRICS.map(m => <MetricChart key={m.key} metric={m} data={data[m.key]} />)}
      </div>

      {/* Process list */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h3 className="text-sm font-semibold text-white mb-4">Top Processes by CPU</h3>
        <table className="data-table">
          <thead><tr><th>Process</th><th>PID</th><th>CPU</th><th>Memory</th><th>Status</th></tr></thead>
          <tbody>
            {processes.map(p => (
              <tr key={p.id}>
                <td><span className="font-mono text-xs text-zinc-200 truncate max-w-xs block">{p.name}</span></td>
                <td><span className="font-mono text-xs text-zinc-500">{p.pid}</span></td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="w-16 h-1.5 bg-zinc-800 rounded-full"><div className="h-full rounded-full bg-orange-500" style={{ width: `${Math.min(p.cpu, 100)}%` }} /></div>
                    <span className="text-xs text-zinc-300">{p.cpu.toFixed(1)}%</span>
                  </div>
                </td>
                <td><span className="text-xs text-zinc-300">{p.mem} MB</span></td>
                <td><span className="badge badge-success">{p.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
