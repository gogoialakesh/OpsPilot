'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Server, FileText, AlertTriangle, Bot, Bell,
  Activity, GitBranch, Plug, Settings, Shield, ChevronLeft,
  ChevronRight, Cpu, Zap, Building2, LogOut, ChevronsUpDown,
  Database, Box, GraduationCap
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { logout } from '@/lib/auth'
import { UserService } from '@/services/api-service'

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
  { label: 'Infrastructure', icon: Server, href: '/infrastructure/servers', matches: '/infrastructure' },
  { label: 'Monitoring', icon: Activity, href: '/monitoring' },
  { label: 'Logs', icon: FileText, href: '/logs' },
  { label: 'Incidents', icon: AlertTriangle, href: '/incidents' },
  { label: 'Alerts', icon: Bell, href: '/alerts' },
  { label: 'AI Engineer', icon: Bot, href: '/ai' },
  { label: 'SRE Library', icon: GraduationCap, href: '/sre' },
  { label: 'Git & Deploy', icon: GitBranch, href: '/git' },
  { label: 'Integrations', icon: Plug, href: '/integrations' },
  { label: 'Audit Logs', icon: Shield, href: '/audit' },
]

const settingsItems = [
  { label: 'Settings', icon: Settings, href: '/settings/profile' },
]

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)
  const pathname = usePathname()
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    UserService.getMe()
      .then(setUser)
      .catch(() => {})
  }, [])

  const handleLogout = () => logout()

  const isActive = (item: { href: string; matches?: string }) => {
    const match = item.matches || item.href
    return pathname.startsWith(match)
  }

  return (
    <aside className={cn(
      'fixed left-0 top-0 h-screen flex flex-col transition-all duration-300 z-50',
      'border-r border-border bg-sidebar',
      collapsed ? 'w-16' : 'w-60'
    )}>
      {/* Logo */}
      <div className={cn('flex items-center h-14 px-4 border-b border-border shrink-0', collapsed ? 'justify-center' : 'gap-3')}>
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary shrink-0">
          <Zap className="w-4 h-4 text-white" />
        </div>
        {!collapsed && (
          <div>
            <span className="text-sm font-bold text-white">OpsPilot</span>
            <span className="text-xs text-zinc-500 block -mt-0.5">AI DevOps Platform</span>
          </div>
        )}
      </div>

      {/* Org selector */}
      {!collapsed && (
        <div className="px-3 py-2 border-b border-border">
          <button className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-zinc-800/60 transition-colors group">
            <div className="w-5 h-5 rounded bg-gradient-to-br from-blue-500 to-purple-500 shrink-0 flex items-center justify-center">
              <Building2 className="w-3 h-3 text-white" />
            </div>
            <span className="text-xs font-medium text-zinc-300 flex-1 text-left truncate">Acme Corporation</span>
            <ChevronsUpDown className="w-3 h-3 text-zinc-500 group-hover:text-zinc-400" />
          </button>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {navItems.map((item) => {
          const active = isActive(item)
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'sidebar-item',
                active && 'active',
                collapsed && 'justify-center px-0'
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className={cn('w-4 h-4 shrink-0', active ? 'text-white' : 'text-zinc-500')} />
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && active && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary" />
              )}
            </Link>
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="border-t border-border px-2 py-3 space-y-0.5">
        {settingsItems.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn('sidebar-item', collapsed && 'justify-center px-0')}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="w-4 h-4 shrink-0 text-zinc-500" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          )
        })}

        {/* User */}
        {!collapsed && (
          <div className="flex items-center gap-2 px-3 py-2 mt-1">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center shrink-0">
              <span className="text-xs font-bold text-white">
                {(user?.name || user?.email || 'A')[0].toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-zinc-300 truncate">{user?.name || 'OpsPilot User'}</p>
              <p className="text-[10px] text-zinc-500 truncate">{user?.email || ''}</p>
            </div>
            <button onClick={handleLogout} className="text-zinc-500 hover:text-zinc-300 transition-colors">
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className={cn('sidebar-item w-full', collapsed && 'justify-center px-0')}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <><ChevronLeft className="w-4 h-4" /><span>Collapse</span></>}
        </button>
      </div>
    </aside>
  )
}
