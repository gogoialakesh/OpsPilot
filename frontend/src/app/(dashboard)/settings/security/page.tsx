'use client'

import { useState } from 'react'
import { Shield, Key, Eye, EyeOff, Plus, Check, RefreshCw, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

const SETTINGS_NAV = [
  { href: '/settings/profile', label: 'Profile' },
  { href: '/settings/organization', label: 'Organization' },
  { href: '/settings/security', label: 'Security' },
  { href: '/settings/billing', label: 'Billing' },
  { href: '/settings/ai-settings', label: 'AI Settings' },
]

export default function SecuritySettingsPage() {
  const [mfaEnabled, setMfaEnabled] = useState(false)
  const [apiKeys, setApiKeys] = useState([
    { id: 'k1', name: 'Production Scraper', value: 'op_live_••••••••••••3a9x', createdAt: '2026-06-01' },
    { id: 'k2', name: 'Local Scraper', value: 'op_live_••••••••••••2f9z', createdAt: '2026-07-02' }
  ])
  const [newKeyName, setNewKeyName] = useState('')
  const [generatedKey, setGeneratedKey] = useState<string | null>(null)

  const handleGenerateKey = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newKeyName.trim()) return
    const newSecret = `op_live_${Math.random().toString(36).substring(2, 15)}${Math.random().toString(36).substring(2, 15)}`
    setGeneratedKey(newSecret)
    setApiKeys(prev => [...prev, { id: `key-${Date.now()}`, name: newKeyName, value: `op_live_••••••••••••${newSecret.slice(-4)}`, createdAt: new Date().toISOString().split('T')[0] }])
    setNewKeyName('')
  }

  const handleDeleteKey = (id: string) => {
    setApiKeys(prev => prev.filter(k => k.id !== id))
  }

  return (
    <div className="flex gap-6 max-w-[1200px]">
      <div className="w-52 shrink-0">
        <h2 className="text-xs font-semibold text-zinc-500 uppercase mb-3">Settings</h2>
        <nav className="space-y-0.5">
          {SETTINGS_NAV.map(item => (
            <Link key={item.href} href={item.href} className={cn('sidebar-item', item.href === '/settings/security' && 'active')}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex-1 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-white">Security & API Keys</h2>
          <p className="text-sm text-zinc-500 mt-0.5">Manage two-factor authentication, sessions, and credentials</p>
        </div>

        {/* 2FA */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-zinc-400" /> Two-Factor Authentication
          </h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-300">Secure your account by adding an additional factor verification code from your mobile authenticator app.</p>
              <p className="text-xs text-zinc-500 mt-0.5">Recommended for production environments.</p>
            </div>
            <button onClick={() => setMfaEnabled(!mfaEnabled)} className={cn('px-4 py-2 rounded-lg text-xs font-medium transition-all', mfaEnabled ? 'bg-green-500/10 border border-green-500/30 text-green-400' : 'bg-primary hover:bg-primary-hover text-white')}>
              {mfaEnabled ? 'Enabled (Turn Off)' : 'Configure MFA'}
            </button>
          </div>
        </div>

        {/* API keys */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Key className="w-4 h-4 text-zinc-400" /> API Keys
          </h3>
          <p className="text-xs text-zinc-300">Generate API tokens to authorize third-party agent scrapers and CLI commands.</p>

          <form onSubmit={handleGenerateKey} className="flex gap-2">
            <input value={newKeyName} onChange={e=>setNewKeyName(e.target.value)} placeholder="API key description (e.g. Scraper Server 3)" className="input-base text-xs" />
            <button type="submit" className="btn-primary text-xs flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Generate</button>
          </form>

          {generatedKey && (
            <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-3 text-xs">
              <p className="font-semibold text-green-400 mb-1">New Key Generated Successfully!</p>
              <p className="text-zinc-400 mb-2">Copy this key now. It will not be shown again.</p>
              <code className="bg-zinc-950 border border-zinc-800 rounded p-2 block font-mono text-white select-all text-xs break-all">{generatedKey}</code>
            </div>
          )}

          <div className="border border-border rounded-lg overflow-hidden">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Description</th><th>Token Preview</th><th>Created At</th><th></th>
                </tr>
              </thead>
              <tbody>
                {apiKeys.map(key => (
                  <tr key={key.id}>
                    <td className="text-xs text-zinc-200">{key.name}</td>
                    <td><code className="text-xs font-mono text-zinc-400">{key.value}</code></td>
                    <td><span className="text-xs text-zinc-500">{key.createdAt}</span></td>
                    <td>
                      <button onClick={() => handleDeleteKey(key.id)} className="p-1 rounded text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
