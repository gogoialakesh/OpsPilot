'use client'

import { useState } from 'react'
import Link from 'next/link'
import { GitBranch, Loader2, ArrowRight, Building2 } from 'lucide-react'
import { api } from '@/lib/api'

export default function SignupPage() {
  const [loading, setLoading] = useState(false)
  const [step, setStep] = useState<'account' | 'org'>('account')
  const [form, setForm] = useState({ name: '', email: '', password: '', orgName: '' })
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (step === 'account') { setStep('org'); return }
    setLoading(true)
    setError(null)
    try {
      const res = await api.post('/auth/register', {
        email: form.email,
        name: form.name,
        password: form.password,
        orgName: form.orgName,
      })
      if (res.data.accessToken) {
        localStorage.setItem('token', res.data.accessToken)
        window.location.href = '/dashboard'
      } else {
        setError('Workspace creation failed.')
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create account. Connection refused.')
      setStep('account') // Go back to account step to allow corrections
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white">
          {step === 'account' ? 'Create your account' : 'Set up your workspace'}
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          {step === 'account' ? 'Start monitoring your infrastructure with AI' : 'Create an organization for your team'}
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {(['account', 'org'] as const).map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all ${step === s || (s === 'account' && step === 'org') ? 'bg-primary text-white' : 'bg-zinc-800 text-zinc-500'}`}>
              {i + 1}
            </div>
            {i === 0 && <div className={`h-px w-8 transition-all ${step === 'org' ? 'bg-primary' : 'bg-zinc-700'}`} />}
          </div>
        ))}
        <span className="ml-1 text-xs text-zinc-500">{step === 'account' ? 'Account details' : 'Organization'}</span>
      </div>

      {error && (
        <div className="p-3 text-xs bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg">
          {error}
        </div>
      )}

      {step === 'account' && (
        <button className="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg bg-zinc-900 border border-border hover:border-zinc-600 hover:bg-zinc-800 transition-all text-sm font-medium text-zinc-200">
          <GitBranch className="w-4 h-4" />
          Continue with GitHub
        </button>
      )}

      {step === 'account' && (
        <div className="relative">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div>
          <div className="relative flex justify-center text-xs"><span className="bg-background px-3 text-zinc-500">or with email</span></div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {step === 'account' ? (
          <>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Full name</label>
              <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="John Doe" className="input-base" required />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Work email</label>
              <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="john@acme.com" className="input-base" required />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Password</label>
              <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" className="input-base" required />
            </div>
          </>
        ) : (
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">Organization name</label>
            <div className="relative">
              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input type="text" value={form.orgName} onChange={(e) => setForm({ ...form, orgName: e.target.value })} placeholder="Acme Corporation" className="input-base pl-10" required />
            </div>
            <p className="mt-1.5 text-xs text-zinc-500">You can invite team members after setup.</p>
          </div>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
          {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating workspace...</> : step === 'account' ? <>Continue <ArrowRight className="w-4 h-4" /></> : <>Create workspace <ArrowRight className="w-4 h-4" /></>}
        </button>
      </form>

      <p className="text-center text-sm text-zinc-500">
        Already have an account?{' '}
        <Link href="/login" className="text-primary hover:text-blue-400 font-medium transition-colors">Sign in</Link>
      </p>
    </div>
  )
}
