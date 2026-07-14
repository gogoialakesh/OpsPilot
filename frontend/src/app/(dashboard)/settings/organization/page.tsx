'use client'

import { useState } from 'react'
import { Building2, Mail, Plus, Save, UserPlus, Users, Trash2 } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

const SETTINGS_NAV = [
  { href: '/settings/profile', label: 'Profile' },
  { href: '/settings/organization', label: 'Organization' },
  { href: '/settings/security', label: 'Security' },
  { href: '/settings/billing', label: 'Billing' },
  { href: '/settings/ai-settings', label: 'AI Settings' },
]

export default function OrganizationSettingsPage() {
  const [saved, setSaved] = useState(false)
  const [form, setForm] = useState({ name: 'Acme Corp', slug: 'acme-corp' })
  const [members, setMembers] = useState([
    { id: 'm1', name: 'John Doe', email: 'john@acme.com', role: 'Super Admin', status: 'ACTIVE' },
    { id: 'm2', name: 'Jane Smith', email: 'jane@acme.com', role: 'DevOps Engineer', status: 'ACTIVE' },
    { id: 'm3', name: 'Bob Wilson', email: 'bob@acme.com', role: 'Developer', status: 'ACTIVE' },
  ])
  const [inviteEmail, setInviteEmail] = useState('')

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const handleInvite = (e: React.FormEvent) => {
    e.preventDefault()
    if (!inviteEmail.trim()) return
    setMembers(prev => [...prev, { id: `m-${Date.now()}`, name: inviteEmail.split('@')[0], email: inviteEmail, role: 'Developer', status: 'INVITED' }])
    setInviteEmail('')
  }

  const handleRemove = (id: string) => {
    setMembers(prev => prev.filter(m => m.id !== id))
  }

  return (
    <div className="flex gap-6 max-w-[1200px]">
      <div className="w-52 shrink-0">
        <h2 className="text-xs font-semibold text-zinc-500 uppercase mb-3">Settings</h2>
        <nav className="space-y-0.5">
          {SETTINGS_NAV.map(item => (
            <Link key={item.href} href={item.href} className={cn('sidebar-item', item.href === '/settings/organization' && 'active')}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex-1 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-white">Organization</h2>
          <p className="text-sm text-zinc-500 mt-0.5">Manage your workspace settings and team members</p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Workspace Name</label>
              <input value={form.name} onChange={e=>setForm({...form,name:e.target.value})} className="input-base" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Workspace Slug</label>
              <input value={form.slug} onChange={e=>setForm({...form,slug:e.target.value})} className="input-base" />
            </div>
          </div>

          <div className="flex items-center justify-end pt-4 border-t border-border">
            <button onClick={handleSave} className={cn('btn-primary flex items-center gap-1.5 text-xs', saved && 'bg-green-600')}>
              <Save className="w-3.5 h-3.5" /> {saved ? 'Saved!' : 'Save Workspace'}
            </button>
          </div>
        </div>

        {/* Team List */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-zinc-400" /> Workspace Members
            </h3>
          </div>

          <form onSubmit={handleInvite} className="flex gap-2">
            <div className="relative flex-1">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input value={inviteEmail} onChange={e=>setInviteEmail(e.target.value)} type="email" placeholder="colleague@acme.com" className="input-base pl-9 text-xs" />
            </div>
            <button type="submit" className="btn-primary text-xs flex items-center gap-1"><UserPlus className="w-3.5 h-3.5" /> Invite</button>
          </form>

          <div className="border border-border rounded-lg overflow-hidden">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th><th>Role</th><th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {members.map(member => (
                  <tr key={member.id}>
                    <td>
                      <div>
                        <p className="text-xs font-medium text-white">{member.name}</p>
                        <p className="text-xs text-zinc-500 font-mono">{member.email}</p>
                      </div>
                    </td>
                    <td><span className="text-xs text-zinc-300">{member.role}</span></td>
                    <td>
                      <span className={cn('badge', member.status === 'ACTIVE' ? 'badge-success' : 'badge-warning')}>
                        {member.status.toLowerCase()}
                      </span>
                    </td>
                    <td>
                      {member.email !== 'john@acme.com' && (
                        <button onClick={() => handleRemove(member.id)} className="p-1 rounded text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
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
