'use client'

import { useState, useEffect } from 'react'
import { User, Mail, Building2, Key, Bell, Shield, LogOut, Save, Camera, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { UserService } from '@/services/api-service'

const SETTINGS_NAV = [
  { href: '/settings/profile', label: 'Profile', icon: User },
  { href: '/settings/organization', label: 'Organization', icon: Building2 },
  { href: '/settings/security', label: 'Security', icon: Shield },
  { href: '/settings/billing', label: 'Billing', icon: Key },
  { href: '/settings/ai-settings', label: 'AI Settings', icon: Key },
]

export default function ProfilePage() {
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState({ name: '', email: '', role: 'DevOps Engineer' })

  useEffect(() => {
    UserService.getMe()
      .then(user => {
        setForm({
          name: user.name || '',
          email: user.email || '',
          role: 'DevOps Engineer'
        })
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async () => {
    setSaved(false)
    try {
      await UserService.updateMe({
        name: form.name,
        email: form.email
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch {
      // failed to save
    }
  }

  return (
    <div className="flex gap-6 max-w-[1200px]">
      {/* Settings nav */}
      <div className="w-52 shrink-0">
        <h2 className="text-xs font-semibold text-zinc-500 uppercase mb-3">Settings</h2>
        <nav className="space-y-0.5">
          {SETTINGS_NAV.map(item => {
            const Icon = item.icon
            return (
              <Link key={item.href} href={item.href} className={cn('sidebar-item', item.href === '/settings/profile' && 'active')}>
                <Icon className="w-4 h-4 shrink-0" />{item.label}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Form */}
      <div className="flex-1 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-white">Profile</h2>
          <p className="text-sm text-zinc-500 mt-0.5">Manage your personal account settings</p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="bg-card border border-border rounded-xl p-6 space-y-6">
            {/* Avatar */}
            <div className="flex items-center gap-4">
              <div className="relative">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center">
                  <span className="text-xl font-bold text-white">
                    {(form.name || form.email || 'A')[0].toUpperCase()}
                  </span>
                </div>
                <button className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-zinc-700 border border-zinc-600 flex items-center justify-center hover:bg-zinc-600 transition-colors">
                  <Camera className="w-3 h-3 text-zinc-300" />
                </button>
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{form.name || 'OpsPilot User'}</p>
                <p className="text-xs text-zinc-500">{form.email} · {form.role}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Full Name</label>
                <input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="input-base" />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email</label>
                <input value={form.email} onChange={e=>setForm({...form,email:e.target.value})} type="email" className="input-base" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Job Title</label>
              <input value={form.role} onChange={e=>setForm({...form,role:e.target.value})} className="input-base max-w-xs" />
            </div>

            <div className="flex items-center justify-end pt-4 border-t border-border">
              <button onClick={handleSave} className={cn('btn-primary flex items-center gap-1.5 text-xs', saved && 'bg-green-600')}>
                <Save className="w-3.5 h-3.5" /> {saved ? 'Saved!' : 'Save Changes'}
              </button>
            </div>
          </div>
        )}

        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <h3 className="text-sm font-semibold text-white">Change Password</h3>
          <div className="space-y-3">
            <div><label className="block text-xs font-medium text-zinc-400 mb-1.5">Current Password</label><input type="password" className="input-base max-w-sm" /></div>
            <div><label className="block text-xs font-medium text-zinc-400 mb-1.5">New Password</label><input type="password" className="input-base max-w-sm" /></div>
          </div>
          <button className="btn-secondary text-xs">Update Password</button>
        </div>

        <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-6">
          <h3 className="text-sm font-semibold text-red-400 mb-2">Danger Zone</h3>
          <p className="text-xs text-zinc-400 mb-4">Permanently delete your account and all associated data.</p>
          <button className="px-4 py-2 rounded-lg bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-medium hover:bg-red-500/25 transition-all">
            Delete Account
          </button>
        </div>
      </div>
    </div>
  )
}
