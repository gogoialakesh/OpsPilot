'use client'

import { useState, useEffect } from 'react'
import { GitBranch, GitCommit, Rocket, ExternalLink, Check, X, Clock, Plus, ArrowRight, Loader2 } from 'lucide-react'
import { GitService } from '@/services/api-service'
import { cn, formatRelative, truncate } from '@/lib/utils'

const deployStatusConfig: Record<string, { cls: string; icon: any; label: string }> = {
  SUCCESS: { cls: 'badge-success', icon: Check, label: 'Success' },
  FAILED: { cls: 'badge-critical', icon: X, label: 'Failed' },
  BUILDING: { cls: 'badge-info', icon: Clock, label: 'Building' },
}

export default function GitPage() {
  const [integration, setIntegration] = useState<any>(null)
  const [repositories, setRepositories] = useState<any[]>([])
  const [activeRepo, setActiveRepo] = useState<any>(null)
  const [username, setUsername] = useState('')
  const [connecting, setConnecting] = useState(false)
  const [deploying, setDeploying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const loadGitState = async () => {
    try {
      const activeInt = await GitService.getIntegration()
      setIntegration(activeInt)
      const repos = await GitService.getRepositories()
      setRepositories(repos)
      if (repos.length > 0) {
        // preserve selected repo if still exists
        setActiveRepo((prev: any) => repos.find(r => r.id === prev?.id) || repos[0])
      }
    } catch {
      // not connected yet
    }
  }

  useEffect(() => {
    loadGitState()
  }, [])

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!username.trim()) return
    setConnecting(true)
    setError(null)
    try {
      const res = await GitService.connectGit(username)
      if (res.success) {
        setIntegration({ provider: 'GITHUB', accessToken: username })
        setRepositories(res.repositories)
        if (res.repositories.length > 0) {
          setActiveRepo(res.repositories[0])
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to connect. Make sure username is valid.')
    } finally {
      setConnecting(false)
    }
  }

  const handleTriggerDeploy = async () => {
    if (!activeRepo) return
    setDeploying(true)
    try {
      await GitService.triggerDeployment(activeRepo.id, activeRepo.defaultBranch)
      await loadGitState()
    } catch {
      // failed deployment
    } finally {
      setDeploying(false)
    }
  }

  // If not connected, show the connect setup screen
  if (!integration) {
    return (
      <div className="max-w-md mx-auto my-16 bg-card border border-border rounded-2xl p-6 space-y-6 animate-fade-in">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mx-auto">
            <GitBranch className="w-6 h-6 text-white" />
          </div>
          <h2 className="text-lg font-bold text-white">Connect Git Account</h2>
          <p className="text-xs text-zinc-500">Integrate with GitHub to monitor repository updates, sync branches, and deploy builds directly from the console.</p>
        </div>

        {error && (
          <div className="p-3 text-xs bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleConnect} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1.5">GitHub Username</label>
            <input
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="e.g. octocat"
              className="input-base text-xs"
              required
            />
          </div>
          <button
            type="submit"
            disabled={connecting}
            className="btn-primary w-full flex items-center justify-center gap-1.5 text-xs font-semibold"
          >
            {connecting ? (
              <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Verifying account...</>
            ) : (
              <>Connect GitHub Account <ArrowRight className="w-3.5 h-3.5" /></>
            )}
          </button>
        </form>
      </div>
    )
  }

  return (
    <div className="flex gap-6 max-w-[1600px] h-[calc(100vh-120px)]">
      {/* Repo list */}
      <div className="w-72 shrink-0 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Repositories</h2>
          <button
            onClick={() => setIntegration(null)}
            className="btn-ghost text-xs flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> Change
          </button>
        </div>
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          {repositories.map(repo => (
            <button
              key={repo.id}
              onClick={() => setActiveRepo(repo)}
              className={cn(
                'w-full text-left bg-card border rounded-xl p-4 transition-all hover:border-zinc-600',
                activeRepo?.id === repo.id ? 'border-primary/50 bg-primary/5' : 'border-border'
              )}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <p className="text-sm font-semibold text-white truncate">{repo.name}</p>
                <span className="badge badge-muted text-xs shrink-0">GitHub</span>
              </div>
              <p className="text-xs text-zinc-500 mb-2 font-mono truncate">{repo.fullName}</p>
              <div className="flex items-center gap-2 text-xs text-zinc-500">
                <span>{repo.language || 'Code'}</span>
                <span>·</span>
                <span className={repo.isPrivate ? 'text-yellow-400' : 'text-green-400'}>
                  {repo.isPrivate ? 'Private' : 'Public'}
                </span>
              </div>
            </button>
          ))}
          {repositories.length === 0 && (
            <div className="text-center py-12 text-zinc-600">
              <p className="text-xs">No repositories imported.</p>
            </div>
          )}
        </div>
      </div>

      {/* Repo detail */}
      {activeRepo && (
        <div className="flex-1 overflow-y-auto bg-card border border-border rounded-xl p-6 space-y-6 animate-fade-in">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-white">{activeRepo.fullName}</h2>
              <div className="flex items-center gap-3 mt-1">
                <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                  <GitBranch className="w-3.5 h-3.5" /> {activeRepo.defaultBranch}
                </div>
                <span className="text-xs text-zinc-500">⭐ {activeRepo.stars} stars</span>
                {activeRepo.language && <span className="badge badge-muted">{activeRepo.language}</span>}
              </div>
            </div>
            <div className="flex gap-2">
              <a
                href={activeRepo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary text-xs flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Open GitHub
              </a>
              <button
                onClick={handleTriggerDeploy}
                disabled={deploying}
                className="btn-primary text-xs flex items-center gap-1.5"
              >
                {deploying ? (
                  <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Deploying...</>
                ) : (
                  <><Rocket className="w-3.5 h-3.5" /> Trigger Build</>
                )}
              </button>
            </div>
          </div>

          {/* Deployments list */}
          <div>
            <h3 className="text-sm font-semibold text-zinc-400 uppercase mb-3">Deployment History</h3>
            <div className="space-y-3">
              {activeRepo.deployments?.map((d: any) => {
                const cfg = deployStatusConfig[d.status] || { cls: 'badge-muted', icon: Clock, label: 'Success' }
                const Icon = cfg.icon
                return (
                  <div
                    key={d.id}
                    className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-4 flex items-center gap-4 hover:border-zinc-700 transition-all"
                  >
                    <div
                      className={cn(
                        'w-8 h-8 rounded-lg flex items-center justify-center border',
                        d.status === 'SUCCESS'
                          ? 'bg-green-500/10 border-green-500/20'
                          : 'bg-blue-500/10 border-blue-500/20'
                      )}
                    >
                      <Icon
                        className={cn(
                          'w-4 h-4',
                          d.status === 'SUCCESS' ? 'text-green-400' : 'text-blue-400'
                        )}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <code className="text-xs text-blue-400 font-mono">{d.commitSha.slice(0, 7)}</code>
                        <p className="text-sm text-zinc-300 truncate">{d.commitMessage}</p>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <span>{d.triggeredBy}</span>
                        <span>·</span>
                        <span>{d.branch}</span>
                        <span>·</span>
                        <span>{formatRelative(d.createdAt)}</span>
                        {d.duration && (
                          <>
                            <span>·</span>
                            <span>{d.duration}s build</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="badge badge-muted">{d.environment}</span>
                      <span className={cn('badge', cfg.cls)}>{cfg.label}</span>
                    </div>
                  </div>
                )
              })}

              {(!activeRepo.deployments || activeRepo.deployments.length === 0) && (
                <div className="text-center py-12 text-zinc-600 bg-zinc-900/40 border border-zinc-800 rounded-xl">
                  <Rocket className="w-8 h-8 mx-auto mb-2 opacity-30 text-zinc-400" />
                  <p className="text-xs">No builds triggered yet. Click "Trigger Build" to launch your first pipeline.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
