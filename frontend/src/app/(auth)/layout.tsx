import { Zap } from 'lucide-react'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background flex">
      {/* Left branding panel */}
      <div className="hidden lg:flex w-1/2 relative overflow-hidden bg-zinc-950 flex-col justify-between p-12">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 via-transparent to-purple-600/10" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        
        <div className="relative flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-primary">
            <Zap className="w-5 h-5 text-white" />
          </div>
          <span className="text-lg font-bold text-white">OpsPilot AI</span>
        </div>
        
        <div className="relative space-y-6">
          <div className="space-y-2">
            <h2 className="text-4xl font-bold text-white leading-tight">
              Your AI-powered<br />DevOps Engineer
            </h2>
            <p className="text-zinc-400 text-lg">
              Monitor infrastructure, detect incidents, identify root causes, and remediate issues — automatically.
            </p>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Servers Monitored', value: '10,000+' },
              { label: 'Incidents Resolved', value: '500K+' },
              { label: 'AI Analyses Daily', value: '1M+' },
              { label: 'Uptime', value: '99.99%' },
            ].map((stat) => (
              <div key={stat.label} className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4">
                <p className="text-2xl font-bold text-white">{stat.value}</p>
                <p className="text-sm text-zinc-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
        
        <p className="relative text-xs text-zinc-600">
          © 2025 OpsPilot AI. Enterprise-grade infrastructure intelligence.
        </p>
      </div>
      
      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <span className="text-base font-bold text-white">OpsPilot AI</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}
