import { api } from '@/lib/api'
import type { DashboardStats, Server, Container, Incident, Alert, LogEntry, AlertRule } from '@/types'


export const DashboardService = {
  getStats: async (): Promise<DashboardStats> => {
    const res = await api.get('/dashboard/stats')
    return res.data
  },

  getActivity: async (): Promise<any[]> => {
    const res = await api.get('/dashboard/activity')
    return res.data
  },
}

export const InfrastructureService = {
  getServers: async (): Promise<Server[]> => {
    const res = await api.get('/infrastructure/servers')
    return res.data
  },

  getContainers: async (): Promise<Container[]> => {
    const res = await api.get('/infrastructure/containers')
    return res.data
  },

  restartContainer: async (id: string): Promise<any> => {
    const res = await api.post(`/infrastructure/containers/${id}/restart`)
    return res.data
  },

  addServer: async (data: { name: string; host: string; port?: number; region?: string; tags?: string[] }): Promise<Server> => {
    const res = await api.post('/infrastructure/servers', data)
    return res.data
  },
}

export const IncidentsService = {
  getIncidents: async (): Promise<Incident[]> => {
    const res = await api.get('/incidents')
    return res.data
  },

  createIncident: async (data: { title: string; description: string; severity: string; affectedServices: string[] }): Promise<Incident> => {
    const res = await api.post('/incidents', data)
    return res.data
  },

  resolveIncident: async (id: string): Promise<Incident> => {
    const res = await api.post(`/incidents/${id}/resolve`)
    return res.data
  },

  generateRca: async (
    id: string,
    onDelta: (text: string) => void,
    onDone: () => void,
    onError: (msg: string) => void,
  ): Promise<void> => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null
    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'

    const res = await fetch(`${API_URL}/api/incidents/${id}/rca`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    })

    if (!res.ok || !res.body) {
      onError('Failed to connect to RCA stream')
      return
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (trimmed === 'data: [DONE]') { onDone(); return }
        if (!trimmed.startsWith('data: ')) continue

        try {
          const json = JSON.parse(trimmed.slice(6))
          if (json.error) { onError(json.error); return }
          if (json.delta) onDelta(json.delta)
        } catch { /* skip malformed */ }
      }
    }

    onDone()
  },

  saveRca: async (id: string, rootCause: string, recommendedFix: string, rcaReport?: string): Promise<Incident> => {
    const res = await api.patch(`/incidents/${id}/rca`, { rootCause, recommendedFix, rcaReport })
    return res.data
  },

  applyFix: async (id: string): Promise<Incident> => {
    const res = await api.post(`/incidents/${id}/apply-fix`)
    return res.data
  },
}



export const AlertsService = {
  getAlerts: async (): Promise<Alert[]> => {
    const res = await api.get('/alerts')
    return res.data
  },

  resolveAlert: async (id: string): Promise<Alert> => {
    const res = await api.post(`/alerts/${id}/resolve`)
    return res.data
  },

  getRules: async (): Promise<AlertRule[]> => {
    const res = await api.get('/alerts/rules')
    return res.data
  },

  createRule: async (data: Omit<AlertRule, 'id' | 'enabled'>): Promise<AlertRule> => {
    const res = await api.post('/alerts/rules', data)
    return res.data
  },

  updateRule: async (id: string, data: Partial<AlertRule>): Promise<AlertRule> => {
    const res = await api.patch(`/alerts/rules/${id}`, data)
    return res.data
  },

  deleteRule: async (id: string): Promise<void> => {
    await api.delete(`/alerts/rules/${id}`)
  },
}


export const LogsService = {
  getLogs: async (level?: string, search?: string): Promise<LogEntry[]> => {
    const res = await api.get('/logs', { params: { level, search } })
    return res.data
  },

  scanAnomalies: async (): Promise<any> => {
    const res = await api.post('/logs/scan')
    return res.data
  },
}

export const AuditService = {
  getLogs: async (): Promise<any[]> => {
    const res = await api.get('/audit')
    return res.data
  },
  logCustomEvent: async (action: string, resource: string, resourceId?: string, metadata?: any): Promise<any> => {
    const res = await api.post('/audit/log', { action, resource, resourceId, metadata })
    return res.data
  },
}

export const UserService = {
  getMe: async (): Promise<any> => {
    const res = await api.get('/users/me')
    return res.data
  },
  updateMe: async (data: { name?: string; email?: string }): Promise<any> => {
    const res = await api.patch('/users/me', data)
    return res.data
  },
}


export const MonitoringService = {
  getTopProcesses: async (): Promise<any[]> => {
    const res = await api.get('/monitoring/processes')
    return res.data
  },
}

export const IntegrationsService = {
  getIntegrations: async (): Promise<any[]> => {
    const res = await api.get('/integrations')
    return res.data
  },
}

export const GitService = {
  getIntegration: async (): Promise<any> => {
    const res = await api.get('/git/integration')
    return res.data
  },

  getRepositories: async (): Promise<any[]> => {
    const res = await api.get('/git/repositories')
    return res.data
  },

  connectGit: async (username: string): Promise<any> => {
    const res = await api.post('/git/connect', { username })
    return res.data
  },

  triggerDeployment: async (repoId: string, branch?: string): Promise<any> => {
    const res = await api.post(`/git/repositories/${repoId}/deploy`, { branch })
    return res.data
  },
}

export const BillingService = {
  createOrder: async (amount: number, planId: string): Promise<any> => {
    const res = await api.post('/billing/create-order', { amount, planId })
    return res.data
  },

  verifyPayment: async (
    orderId: string,
    paymentId: string,
    signature: string,
    planId: string,
  ): Promise<any> => {
    const res = await api.post('/billing/verify-payment', {
      orderId,
      paymentId,
      signature,
      planId,
    })
    return res.data
  },
}

export const SreService = {
  getRunbook: async (service?: string): Promise<string[]> => {
    const res = await api.get('/sre/runbook', { params: { service } })
    return res.data
  },

  getKnowledgeEntries: async (): Promise<any[]> => {
    const res = await api.get('/sre/knowledge')
    return res.data
  },

  createKnowledgeEntry: async (data: {
    incidentTitle: string
    rootCause: string
    resolution: string
    timeToRecover: string
    lessonsLearned: string
  }): Promise<any> => {
    const res = await api.post('/sre/knowledge', data)
    return res.data
  },
}


