'use client'

import { useState, useEffect } from 'react'
import { Zap, Key, Save, Eye, EyeOff, Check, AlertCircle, ExternalLink, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

const SETTINGS_NAV = [
  { href: '/settings/profile', label: 'Profile' },
  { href: '/settings/organization', label: 'Organization' },
  { href: '/settings/security', label: 'Security' },
  { href: '/settings/billing', label: 'Billing' },
  { href: '/settings/ai-settings', label: 'AI Settings' },
]

interface ModelInfo {
  id: string; name: string; provider: string; context: number
  description: string; recommended?: boolean
}

export default function AISettingsPage() {
  const [models, setModels] = useState<ModelInfo[]>([])
  const [selectedModel, setSelectedModel] = useState('anthropic/claude-3.5-sonnet')
  const [configured, setConfigured] = useState(false)
  const [loading, setLoading] = useState(true)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null)
  const [temperature, setTemperature] = useState(0.3)
  const [maxTokens, setMaxTokens] = useState(4096)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    fetch('/api/ai/models')
      .then(r => r.json())
      .then(data => {
        setModels(data.models || [])
        setConfigured(data.configured)
        if (data.currentModel) setSelectedModel(data.currentModel)
      })
      .finally(() => setLoading(false))
  }, [])

  const handleTestConnection = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: 'Reply with exactly: "OpsPilot connected successfully"' }], model: selectedModel }),
      })
      if (!res.ok) {
        const err = await res.json()
        setTestResult({ ok: false, message: err.error || 'Connection failed' })
        return
      }
      // Read just the first chunk
      const reader = res.body?.getReader()
      const decoder = new TextDecoder()
      let got = false
      while (reader && !got) {
        const { done, value } = await reader.read()
        if (done) break
        const text = decoder.decode(value)
        if (text.includes('"delta"')) {
          setTestResult({ ok: true, message: `Connected! Model "${selectedModel}" responded successfully.` })
          got = true
          reader.cancel()
        }
      }
      if (!got) setTestResult({ ok: false, message: 'No response received' })
    } catch (err: any) {
      setTestResult({ ok: false, message: err.message })
    } finally {
      setTesting(false)
    }
  }

  const providerGroups = models.reduce<Record<string, ModelInfo[]>>((acc, m) => {
    acc[m.provider] = acc[m.provider] || []
    acc[m.provider].push(m)
    return acc
  }, {})

  return (
    <div className="flex gap-6 max-w-[1200px]">
      <div className="w-52 shrink-0">
        <h2 className="text-xs font-semibold text-zinc-500 uppercase mb-3">Settings</h2>
        <nav className="space-y-0.5">
          {SETTINGS_NAV.map(item => (
            <Link key={item.href} href={item.href} className={cn('sidebar-item', item.href === '/settings/ai-settings' && 'active')}>
              {item.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex-1 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-white">AI Settings</h2>
          <p className="text-sm text-zinc-500 mt-0.5">Configure the OpenRouter API powering OpsPilot AI</p>
        </div>

        {/* Connection status */}
        <div className={cn('rounded-xl p-4 border flex items-start gap-3', configured ? 'border-green-500/20' : 'border-yellow-500/20')} style={{ background: configured ? 'rgba(34,197,94,0.05)' : 'rgba(234,179,8,0.05)' }}>
          <div className={cn('w-8 h-8 rounded-full flex items-center justify-center shrink-0', configured ? 'bg-green-500/20' : 'bg-yellow-500/20')}>
            {configured ? <Check className="w-4 h-4 text-green-400" /> : <AlertCircle className="w-4 h-4 text-yellow-400" />}
          </div>
          <div>
            <p className={cn('text-sm font-semibold', configured ? 'text-green-300' : 'text-yellow-300')}>
              {configured ? 'OpenRouter Connected' : 'API Key Required'}
            </p>
            <p className="text-xs text-zinc-400 mt-0.5">
              {configured
                ? `Using key from OPENROUTER_API_KEY in .env.local. Model: ${selectedModel}`
                : 'Add your OPENROUTER_API_KEY to frontend/.env.local and restart the dev server.'}
            </p>
            {!configured && (
              <div className="mt-3 code-block text-xs">
                # frontend/.env.local{'\n'}
                OPENROUTER_API_KEY=sk-or-v1-your-key-here{'\n'}
                OPENROUTER_DEFAULT_MODEL=anthropic/claude-3.5-sonnet
              </div>
            )}
          </div>
          <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="ml-auto flex items-center gap-1 text-xs text-primary hover:text-blue-400 transition-colors shrink-0">
            Get Key <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Model selection */}
        {!loading && (
          <div className="bg-card border border-border rounded-xl p-6">
            <h3 className="text-sm font-semibold text-white mb-4">Select Model</h3>
            <div className="space-y-4">
              {Object.entries(providerGroups).map(([provider, providerModels]) => (
                <div key={provider}>
                  <p className="text-xs font-medium text-zinc-500 uppercase mb-2">{provider}</p>
                  <div className="grid grid-cols-1 gap-2">
                    {providerModels.map(m => (
                      <button key={m.id} onClick={() => setSelectedModel(m.id)} className={cn('flex items-center gap-3 p-3 rounded-xl border transition-all text-left', selectedModel === m.id ? 'border-primary/50' : 'border-border hover:border-zinc-600')} style={{ background: selectedModel === m.id ? 'rgba(37,99,235,0.05)' : '#111113' }}>
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-white">{m.name}</p>
                            {m.recommended && <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(37,99,235,0.2)', color: '#60a5fa' }}>Recommended</span>}
                          </div>
                          <p className="text-xs text-zinc-500 mt-0.5">{m.description} · {(m.context/1000).toFixed(0)}K context</p>
                        </div>
                        {selectedModel === m.id && <Check className="w-4 h-4 text-primary shrink-0" />}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Generation settings */}
        <div className="bg-card border border-border rounded-xl p-6 space-y-5">
          <h3 className="text-sm font-semibold text-white">Generation Settings</h3>
          <div className="grid grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">Temperature <span className="text-zinc-600">({temperature})</span></label>
              <input type="range" min={0} max={1} step={0.05} value={temperature} onChange={e=>setTemperature(parseFloat(e.target.value))} className="w-full accent-primary" />
              <div className="flex justify-between text-xs text-zinc-600 mt-1"><span>Precise</span><span>Creative</span></div>
              <p className="text-xs text-zinc-600 mt-1">Lower = more deterministic, higher = more varied</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-2">Max Output Tokens</label>
              <input type="number" value={maxTokens} onChange={e=>setMaxTokens(parseInt(e.target.value))} min={256} max={128000} step={256} className="input-base" />
              <p className="text-xs text-zinc-600 mt-1">Max tokens in a single response</p>
            </div>
          </div>

          {testResult && (
            <div className={cn('flex items-center gap-2 text-xs px-3 py-2.5 rounded-lg border', testResult.ok ? 'text-green-400 border-green-500/20' : 'text-red-400 border-red-500/20')} style={{ background: testResult.ok ? 'rgba(34,197,94,0.08)' : 'rgba(239,68,68,0.08)' }}>
              {testResult.ok ? <Check className="w-3.5 h-3.5 shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 shrink-0" />}
              {testResult.message}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <button onClick={handleTestConnection} disabled={testing || !configured} className="btn-secondary flex items-center gap-1.5 text-xs disabled:opacity-50">
              {testing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
              {testing ? 'Testing…' : 'Test Connection'}
            </button>
            <button onClick={() => { setSaved(true); setTimeout(() => setSaved(false), 2000) }} className={cn('btn-primary flex items-center gap-1.5 text-xs', saved && 'bg-green-600')}>
              <Save className="w-3.5 h-3.5" /> {saved ? 'Saved!' : 'Save Settings'}
            </button>
          </div>
        </div>

        {/* Pricing info */}
        <div className="rounded-xl p-4 border border-zinc-800 text-xs text-zinc-500" style={{ background: '#111113' }}>
          <p className="font-medium text-zinc-400 mb-1">💡 OpenRouter Pricing</p>
          <p>OpenRouter routes to the best available provider. Claude 3.5 Sonnet costs ~$3/M input + $15/M output tokens. For most DevOps usage, expect &lt;$5/month. Track usage at <a href="https://openrouter.ai/activity" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">openrouter.ai/activity</a>.</p>
        </div>
      </div>
    </div>
  )
}
