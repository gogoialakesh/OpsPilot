'use client'

import { useState, useRef, useEffect } from 'react'
import { Search, Bell, Settings, Command, Plus, ChevronDown, AlertCircle, Sparkles, Server, AlertTriangle, LogOut, User } from 'lucide-react'
import { cn } from '@/lib/utils'
import { logout } from '@/lib/auth'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { AlertsService, UserService } from '@/services/api-service'

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/infrastructure': 'Infrastructure',
  '/monitoring': 'Monitoring',
  '/logs': 'Log Center',
  '/incidents': 'Incident Center',
  '/alerts': 'Alert Center',
  '/ai': 'AI Engineer',
  '/git': 'Git & Deploy',
  '/integrations': 'Integrations',
  '/audit': 'Audit Logs',
  '/settings': 'Settings',
}

export default function Header() {
  const [searchOpen, setSearchOpen] = useState(false)
  const [newDropdownOpen, setNewDropdownOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [activeAlertsCount, setActiveAlertsCount] = useState(0)
  const [user, setUser] = useState<{ name?: string; email?: string } | null>(null)
  const pathname = usePathname()
  const router = useRouter()
  const dropdownRef = useRef<HTMLDivElement>(null)
  const userMenuRef = useRef<HTMLDivElement>(null)

  const title = Object.entries(pageTitles).find(([k]) => pathname.startsWith(k))?.[1] || 'OpsPilot'

  useEffect(() => {
    UserService.getMe()
      .then(setUser)
      .catch(() => {})
  }, [])

  // Fetch alerts count from DB
  useEffect(() => {
    const fetchCount = () => {
      AlertsService.getAlerts()
        .then(list => {
          const firing = list.filter(a => a.status === 'FIRING')
          setActiveAlertsCount(firing.length)
        })
        .catch(() => {})
    }
    fetchCount()
    const interval = setInterval(fetchCount, 5000)
    return () => clearInterval(interval)
  }, [])

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setNewDropdownOpen(false)
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header className="fixed top-0 right-0 left-60 h-14 z-40 flex items-center gap-4 px-6 border-b border-border bg-background/80 backdrop-blur-md">
      {/* Page title */}
      <div className="flex-1">
        <h1 className="text-sm font-semibold text-white">{title}</h1>
      </div>

      {/* Search */}
      <button
        onClick={() => setSearchOpen(true)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-900 border border-border text-sm text-zinc-500 hover:border-zinc-600 hover:text-zinc-400 transition-all group"
      >
        <Search className="w-3.5 h-3.5" />
        <span className="hidden sm:block">Search...</span>
        <kbd className="hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-zinc-800 text-xs text-zinc-500 border border-zinc-700">
          <Command className="w-2.5 h-2.5" /> K
        </kbd>
      </button>

      {/* Alert badge (clickable to /alerts) */}
      <Link href="/alerts" className="relative p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-all">
        <Bell className="w-4 h-4" />
        {activeAlertsCount > 0 && (
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500 border border-background" />
        )}
      </Link>

      {/* Quick actions (New Dropdown) */}
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setNewDropdownOpen(!newDropdownOpen)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-xs font-semibold transition-colors"
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:block">New</span>
          <ChevronDown className="w-3 h-3" />
        </button>

        {newDropdownOpen && (
          <div className="absolute right-0 mt-1.5 w-48 rounded-xl border border-border shadow-xl z-50 overflow-hidden" style={{ background: '#111113' }}>
            <div className="p-1">
              <button
                onClick={() => {
                  setNewDropdownOpen(false)
                  router.push('/ai')
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-blue-400" /> New AI Conversation
              </button>
              <button
                onClick={() => {
                  setNewDropdownOpen(false)
                  router.push('/infrastructure/servers')
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <Server className="w-3.5 h-3.5 text-green-400" /> Add Server
              </button>
              <button
                onClick={() => {
                  setNewDropdownOpen(false)
                  router.push('/incidents')
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-orange-400" /> Create Incident
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Active alert indicator (clickable to /alerts) */}
      <Link
        href="/alerts"
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-all"
        style={{ background: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.2)' }}
      >
        <AlertCircle className="w-3.5 h-3.5 text-red-400" />
        <span className="text-xs font-semibold text-red-400">{activeAlertsCount} alerts</span>
      </Link>

      {/* User menu */}
      <div className="relative" ref={userMenuRef}>
        <button
          onClick={() => setUserMenuOpen(!userMenuOpen)}
          className="flex items-center justify-center w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 hover:ring-2 hover:ring-zinc-600 transition-all"
          title={user?.name || 'Account'}
        >
          <span className="text-xs font-bold text-white">
            {(user?.name || user?.email || 'A')[0].toUpperCase()}
          </span>
        </button>

        {userMenuOpen && (
          <div className="absolute right-0 mt-1.5 w-56 rounded-xl border border-border shadow-xl z-50 overflow-hidden" style={{ background: '#111113' }}>
            <div className="px-3 py-2.5 border-b border-border">
              <p className="text-xs font-medium text-zinc-200 truncate">{user?.name || 'OpsPilot User'}</p>
              <p className="text-[11px] text-zinc-500 truncate">{user?.email || ''}</p>
            </div>
            <div className="p-1">
              <button
                onClick={() => {
                  setUserMenuOpen(false)
                  router.push('/settings/profile')
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <User className="w-3.5 h-3.5 text-zinc-400" /> Profile
              </button>
              <button
                onClick={() => {
                  setUserMenuOpen(false)
                  router.push('/settings/security')
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <Settings className="w-3.5 h-3.5 text-zinc-400" /> Settings
              </button>
              <button
                onClick={() => {
                  setUserMenuOpen(false)
                  logout()
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-left text-xs text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" /> Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  )
}
