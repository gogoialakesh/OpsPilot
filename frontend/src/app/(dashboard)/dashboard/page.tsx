'use client'

import { useState, useEffect } from 'react'
import {
  Server, Box, Cpu, MemoryStick, HardDrive, AlertTriangle,
  DollarSign, Rocket, TrendingUp, TrendingDown, Activity, RefreshCw
} from 'lucide-react'
import {
  LineChart, Line, AreaChart, Area, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { mockCpuData, mockMemoryData, mockLatencyData, mockDeploymentHistory, mockIncidentTrend } from '@/lib/mock-data'
import { cn, formatRelative, formatCurrency, generateMockTimeSeries } from '@/lib/utils'
import { DashboardService } from '@/services/api-service'
import type { DashboardStats } from '@/types'

const StatCard = ({ title, value, unit, icon: Icon, color, trend, trendLabel }: {
  title: string; value: number | string; unit?: string; icon: React.ElementType
  color: string; trend?: number; trendLabel?: string
}) => (
  <div className="stat-card group">
    <div className="flex items-start justify-between mb-3">
      <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">{title}</p>
      <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', color)}>
        <Icon className="w-4 h-4 text-white" />
      </div>
    </div>
    <div className="flex items-end gap-1.5">
      <p className="text-2xl font-bold text-white">{value}</p>
      {unit && <span className="text-sm text-zinc-500 mb-0.5">{unit}</span>}
    </div>
    {trend !== undefined && (
      <div className={cn('flex items-center gap-1 mt-2 text-xs font-medium', trend >= 0 ? 'text-green-400' : 'text-red-400')}>
        {trend >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
        <span>{Math.abs(trend)}{trendLabel}</span>
        <span className="text-zinc-600 font-normal">vs last hour</span>
      </div>
    )}
  </div>
)

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-zinc-900 border border-zinc-700 rounded-lg p-2.5 shadow-xl">
      <p className="text-xs text-zinc-400 mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-xs font-medium" style={{ color: p.color }}>
          {p.name}: {typeof p.value === 'number' ? p.value.toFixed(1) : p.value}{p.unit || ''}
        </p>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const [mounted, setMounted] = useState(false)
  const [refreshTime, setRefreshTime] = useState(new Date())
  const [cpuData, setCpuData] = useState(mockCpuData)
  const [statsData, setStatsData] = useState<DashboardStats | null>(null)
  const [activity, setActivity] = useState<any[]>([])

  useEffect(() => {
    setMounted(true)
    DashboardService.getStats().then(setStatsData).catch(() => {})
    DashboardService.getActivity().then(setActivity).catch(() => {})
  }, [refreshTime])


  useEffect(() => {
    const interval = setInterval(() => {
      setRefreshTime(new Date())
      setCpuData(prev => [...prev.slice(1), { time: new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' }), value: Math.round((20 + Math.random() * 60) * 10) / 10 }])
    }, 5000)
    return () => clearInterval(interval)
  }, [])

  const stats = statsData ? [
    { title: 'Active Servers', value: statsData.activeServers, icon: Server, color: 'bg-blue-600', trend: statsData.trends.activeServers, trendLabel: ' new' },
    { title: 'Running Containers', value: statsData.runningContainers, icon: Box, color: 'bg-cyan-600', trend: statsData.trends.runningContainers, trendLabel: ' added' },
    { title: 'CPU Usage', value: statsData.cpuUsage.toFixed(1), unit: '%', icon: Cpu, color: 'bg-orange-600', trend: statsData.trends.cpuUsage, trendLabel: '%' },
    { title: 'Memory Usage', value: statsData.memoryUsage.toFixed(1), unit: '%', icon: MemoryStick, color: 'bg-purple-600', trend: statsData.trends.memoryUsage, trendLabel: '%' },
    { title: 'Disk Usage', value: statsData.diskUsage.toFixed(1), unit: '%', icon: HardDrive, color: 'bg-teal-600' },
    { title: 'Active Alerts', value: statsData.activeAlerts, icon: AlertTriangle, color: 'bg-red-600', trend: statsData.trends.activeAlerts, trendLabel: '' },
    { title: 'Monthly AI Cost', value: formatCurrency(statsData.monthlyAiCost), icon: DollarSign, color: 'bg-emerald-600' },
    { title: 'Deployments Today', value: statsData.deploymentsToday, icon: Rocket, color: 'bg-violet-600' },
  ] : []

  return (
    <div className="space-y-6 max-w-[1600px]">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">System Overview</h2>
          <p className="text-sm text-zinc-500 mt-0.5">Real-time infrastructure health · Updated {mounted ? refreshTime.toLocaleTimeString() : '--:--:--'}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg px-3 py-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-green-400 pulse-dot" />
            All systems operational
          </div>
          <button className="btn-secondary flex items-center gap-1.5 text-xs">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((s) => <StatCard key={s.title} {...s} />)}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* CPU */}
        <div className="chart-container">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">CPU Usage</h3>
              <p className="text-xs text-zinc-500">Across all servers (avg)</p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-orange-400 bg-orange-500/10 border border-orange-500/20 rounded-md px-2 py-1">
              <Activity className="w-3 h-3" /> Live
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={cpuData}>
              <defs>
                <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f97316" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#f97316" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#71717a' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11, fill: '#71717a' }} tickLine={false} axisLine={false} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="value" name="CPU" stroke="#f97316" strokeWidth={2} fill="url(#cpuGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Memory */}
        <div className="chart-container">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Memory Usage</h3>
              <p className="text-xs text-zinc-500">Across all servers (avg)</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={mockMemoryData}>
              <defs>
                <linearGradient id="memGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#a855f7" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#71717a' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 11, fill: '#71717a' }} tickLine={false} axisLine={false} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="value" name="Memory" stroke="#a855f7" strokeWidth={2} fill="url(#memGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* API Latency */}
        <div className="chart-container">
          <h3 className="text-sm font-semibold text-white mb-1">API Latency</h3>
          <p className="text-xs text-zinc-500 mb-4">P95 response time (ms)</p>
          <ResponsiveContainer width="100%" height={150}>
            <LineChart data={mockLatencyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}ms`} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="value" name="Latency" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Deployment History */}
        <div className="chart-container">
          <h3 className="text-sm font-semibold text-white mb-1">Deployment History</h3>
          <p className="text-xs text-zinc-500 mb-4">Last 7 days</p>
          <ResponsiveContainer width="100%" height={150}>
            <BarChart data={mockDeploymentHistory} barSize={16} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="success" name="Success" fill="#22c55e" radius={[3, 3, 0, 0]} />
              <Bar dataKey="failed" name="Failed" fill="#ef4444" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Incident Trend */}
        <div className="chart-container">
          <h3 className="text-sm font-semibold text-white mb-1">Incident Trend</h3>
          <p className="text-xs text-zinc-500 mb-4">Last 14 days by severity</p>
          <ResponsiveContainer width="100%" height={150}>
            <AreaChart data={mockIncidentTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} interval={6} />
              <YAxis tick={{ fontSize: 10, fill: '#71717a' }} tickLine={false} axisLine={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="critical" name="Critical" stroke="#ef4444" fill="#ef444415" strokeWidth={1.5} dot={false} />
              <Area type="monotone" dataKey="high" name="High" stroke="#f97316" fill="#f9731615" strokeWidth={1.5} dot={false} />
              <Area type="monotone" dataKey="medium" name="Medium" stroke="#eab308" fill="#eab30815" strokeWidth={1.5} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Activity Feed */}
      <div className="chart-container">
        <h3 className="text-sm font-semibold text-white mb-4">Recent Activity</h3>
        <div className="space-y-0">
          {activity.map((item) => (
            <div key={item.id} className="flex items-start gap-4 py-3 border-b border-zinc-800/50 last:border-0 hover:bg-zinc-800/20 -mx-5 px-5 transition-colors">
              <div className="text-lg shrink-0 mt-0.5">{item.icon}</div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-zinc-200">{item.title}</p>
                <p className="text-xs text-zinc-500">{item.description}</p>
              </div>
              <span className="text-xs text-zinc-600 shrink-0">{formatRelative(item.timestamp)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
