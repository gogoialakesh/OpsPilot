'use client'

import { useState } from 'react'
import {
  Layers, Box, Server, Activity, Plus, Search, Filter, ShieldAlert,
  CheckCircle2, AlertTriangle, Play, RefreshCw, Trash2, ListFilter, Cpu, HardDrive
} from 'lucide-react'
import { cn } from '@/lib/utils'
import type {
  KubernetesCluster, KubernetesPod, KubernetesDeployment,
  KubernetesService, KubernetesEvent, KubernetesNode
} from '@/types'

const mockClusters: KubernetesCluster[] = [
  {
    id: 'k1',
    name: 'prod-us-east',
    version: 'v1.28.4',
    status: 'HEALTHY',
    nodes: 5,
    pods: 47,
    services: 18,
    region: 'us-east-1',
    provider: 'EKS',
    cpuUsage: 54,
    memUsage: 68,
    podsRunning: 45,
    podsPending: 2,
    podsFailed: 0
  },
  {
    id: 'k2',
    name: 'prod-eu-west',
    version: 'v1.27.8',
    status: 'DEGRADED',
    nodes: 3,
    pods: 22,
    services: 12,
    region: 'eu-west-1',
    provider: 'GKE',
    cpuUsage: 89,
    memUsage: 74,
    podsRunning: 18,
    podsPending: 1,
    podsFailed: 3
  },
]

const mockPods: Record<string, KubernetesPod[]> = {
  k1: [
    { name: 'opspilot-api-7d8f9c-xkp2m', namespace: 'production', status: 'Running', ready: '1/1', restarts: 0, age: '3d', node: 'node-1', cpuRequest: '250m', memRequest: '256Mi', cpuUsage: '142m', memUsage: '198Mi', labels: { app: 'opspilot-api', env: 'production' } },
    { name: 'opspilot-api-7d8f9c-mnq8t', namespace: 'production', status: 'Running', ready: '1/1', restarts: 0, age: '3d', node: 'node-2', cpuRequest: '250m', memRequest: '256Mi', cpuUsage: '98m', memUsage: '210Mi', labels: { app: 'opspilot-api', env: 'production' } },
    { name: 'redis-master-0', namespace: 'production', status: 'Running', ready: '1/1', restarts: 0, age: '7d', node: 'node-3', cpuRequest: '100m', memRequest: '128Mi', cpuUsage: '45m', memUsage: '96Mi', labels: { app: 'redis', role: 'master' } },
    { name: 'postgres-0', namespace: 'production', status: 'Running', ready: '1/1', restarts: 0, age: '14d', node: 'node-4', cpuRequest: '1000m', memRequest: '2Gi', cpuUsage: '340m', memUsage: '1.2Gi', labels: { app: 'postgres' } },
    { name: 'prometheus-0', namespace: 'monitoring', status: 'Running', ready: '1/1', restarts: 0, age: '30d', node: 'node-5', cpuRequest: '200m', memRequest: '512Mi', cpuUsage: '185m', memUsage: '420Mi', labels: { app: 'prometheus' } },
  ],
  k2: [
    { name: 'opspilot-worker-6c4b5-zp9kq', namespace: 'production', status: 'Pending', ready: '0/1', restarts: 3, age: '2h', node: 'node-1-west', cpuRequest: '500m', memRequest: '512Mi', cpuUsage: '0m', memUsage: '0Mi', labels: { app: 'opspilot-worker' } },
    { name: 'payment-service-8f92-lq2mz', namespace: 'production', status: 'Failed', ready: '0/1', restarts: 8, age: '4h', node: 'node-2-west', cpuRequest: '200m', memRequest: '256Mi', cpuUsage: '0m', memUsage: '0Mi', labels: { app: 'payment' } },
    { name: 'nginx-ingress-controller-abc', namespace: 'ingress', status: 'Running', ready: '1/1', restarts: 1, age: '12d', node: 'node-3-west', cpuRequest: '150m', memRequest: '256Mi', cpuUsage: '45m', memUsage: '128Mi', labels: { app: 'ingress-nginx' } },
  ]
}

const mockDeployments: Record<string, KubernetesDeployment[]> = {
  k1: [
    { name: 'opspilot-api', namespace: 'production', ready: '2/2', upToDate: 2, available: 2, age: '3d', image: 'opspilot/api:v2.4.1', strategy: 'RollingUpdate' },
    { name: 'redis', namespace: 'production', ready: '1/1', upToDate: 1, available: 1, age: '7d', image: 'redis:7-alpine', strategy: 'Recreate' }
  ],
  k2: [
    { name: 'opspilot-worker', namespace: 'production', ready: '0/1', upToDate: 1, available: 0, age: '2h', image: 'opspilot/worker:v1.2.0', strategy: 'RollingUpdate' },
    { name: 'payment-service', namespace: 'production', ready: '0/1', upToDate: 1, available: 0, age: '4h', image: 'opspilot/payment:v1.0.4', strategy: 'RollingUpdate' }
  ]
}

const mockServices: Record<string, KubernetesService[]> = {
  k1: [
    { name: 'opspilot-api', namespace: 'production', type: 'ClusterIP', clusterIP: '10.96.0.45', ports: '80/TCP', age: '3d' },
    { name: 'postgres', namespace: 'production', type: 'ClusterIP', clusterIP: '10.96.12.18', ports: '5432/TCP', age: '14d' },
    { name: 'kubernetes-dashboard', namespace: 'kube-system', type: 'LoadBalancer', clusterIP: '10.96.100.22', externalIP: '34.120.45.19', ports: '443:30201/TCP', age: '30d' }
  ],
  k2: [
    { name: 'payment-service', namespace: 'production', type: 'ClusterIP', clusterIP: '10.100.8.99', ports: '8080/TCP', age: '4h' },
    { name: 'nginx-ingress', namespace: 'ingress', type: 'LoadBalancer', clusterIP: '10.100.15.22', externalIP: '35.210.198.42', ports: '80:31250/TCP,443:31251/TCP', age: '12d' }
  ]
}

const mockNodes: Record<string, KubernetesNode[]> = {
  k1: [
    { name: 'node-1', status: 'Ready', roles: 'control-plane,master', age: '30d', version: 'v1.28.4', internalIP: '10.128.0.11', os: 'Ubuntu 22.04 LTS', cpu: '4 vCPU', memory: '16 GiB', cpuUsage: 45, memUsage: 62 },
    { name: 'node-2', status: 'Ready', roles: 'worker', age: '30d', version: 'v1.28.4', internalIP: '10.128.0.12', os: 'Ubuntu 22.04 LTS', cpu: '8 vCPU', memory: '32 GiB', cpuUsage: 65, memUsage: 72 },
    { name: 'node-3', status: 'Ready', roles: 'worker', age: '30d', version: 'v1.28.4', internalIP: '10.128.0.13', os: 'Ubuntu 22.04 LTS', cpu: '8 vCPU', memory: '32 GiB', cpuUsage: 55, memUsage: 60 },
  ],
  k2: [
    { name: 'node-1-west', status: 'Ready', roles: 'worker', age: '12d', version: 'v1.27.8', internalIP: '10.132.0.21', os: 'Ubuntu 22.04 LTS', cpu: '4 vCPU', memory: '16 GiB', cpuUsage: 92, memUsage: 85 },
    { name: 'node-2-west', status: 'Ready', roles: 'worker', age: '12d', version: 'v1.27.8', internalIP: '10.132.0.22', os: 'Ubuntu 22.04 LTS', cpu: '4 vCPU', memory: '16 GiB', cpuUsage: 85, memUsage: 68 },
  ]
}

const mockEvents: Record<string, KubernetesEvent[]> = {
  k1: [
    { type: 'Normal', reason: 'Scheduled', object: 'Pod/opspilot-api-7d8f9c-xkp2m', message: 'Successfully assigned production/opspilot-api-7d8f9c-xkp2m to node-1', count: 1, age: '3d', namespace: 'production' },
    { type: 'Normal', reason: 'Pulling', object: 'Pod/opspilot-api-7d8f9c-xkp2m', message: 'Pulling image "opspilot/api:v2.4.1"', count: 1, age: '3d', namespace: 'production' }
  ],
  k2: [
    { type: 'Warning', reason: 'FailedScheduling', object: 'Pod/opspilot-worker-6c4b5-zp9kq', message: '0/3 nodes are available: 3 Insufficient memory.', count: 42, age: '12m', namespace: 'production' },
    { type: 'Warning', reason: 'BackOff', object: 'Pod/payment-service-8f92-lq2mz', message: 'Back-off restarting failed container', count: 18, age: '2m', namespace: 'production' }
  ]
}

export default function KubernetesPage() {
  const [selectedCluster, setSelectedCluster] = useState<KubernetesCluster>(mockClusters[0])
  const [activeTab, setActiveTab] = useState<'pods' | 'deployments' | 'services' | 'nodes' | 'events'>('pods')
  const [namespaceFilter, setNamespaceFilter] = useState<string>('ALL')
  const [search, setSearch] = useState('')

  const pods = mockPods[selectedCluster.id] || []
  const deployments = mockDeployments[selectedCluster.id] || []
  const services = mockServices[selectedCluster.id] || []
  const nodes = mockNodes[selectedCluster.id] || []
  const events = mockEvents[selectedCluster.id] || []

  // Extract unique namespaces
  const namespaces = ['ALL', ...Array.from(new Set([
    ...pods.map(p => p.namespace),
    ...deployments.map(d => d.namespace),
    ...services.map(s => s.namespace)
  ]))]

  return (
    <div className="space-y-6 max-w-[1600px]">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Kubernetes Dashboard</h2>
          <p className="text-sm text-zinc-500 mt-0.5">
            Monitor and manage your Kubernetes infrastructure and workloads
          </p>
        </div>
        <button className="btn-primary text-xs flex items-center gap-1.5"><Plus className="w-3 h-3" /> Add Cluster</button>
      </div>

      {/* Cluster selection & Resource health rings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {mockClusters.map(c => (
          <button
            key={c.id}
            onClick={() => { setSelectedCluster(c); setNamespaceFilter('ALL'); }}
            className={cn(
              'bg-card border rounded-xl p-5 text-left hover:border-zinc-700 transition-all flex justify-between items-center',
              selectedCluster.id === c.id ? 'border-primary/50 bg-primary/5' : 'border-border'
            )}
          >
            <div className="space-y-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-bold text-white">{c.name}</p>
                  <span className={cn('badge', c.status === 'HEALTHY' ? 'badge-success' : 'badge-warning')}>{c.status}</span>
                </div>
                <p className="text-xs text-zinc-500">{c.provider} · {c.region} · {c.version}</p>
              </div>
              <div className="flex gap-4">
                <div>
                  <p className="text-xs text-zinc-500">Pods</p>
                  <p className="text-sm font-semibold text-zinc-300">{c.podsRunning} / {c.pods}</p>
                </div>
                <div>
                  <p className="text-xs text-zinc-500">Nodes</p>
                  <p className="text-sm font-semibold text-zinc-300">{c.nodes}</p>
                </div>
              </div>
            </div>

            {/* Micro Health Gauges */}
            <div className="flex gap-4 shrink-0">
              <div className="flex flex-col items-center">
                <div className="relative w-12 h-12 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="24" cy="24" r="20" className="stroke-zinc-800" strokeWidth="3" fill="transparent" />
                    <circle cx="24" cy="24" r="20"
                      className={cn(c.cpuUsage && c.cpuUsage > 80 ? 'stroke-red-500' : 'stroke-blue-500')}
                      strokeWidth="3"
                      fill="transparent"
                      strokeDasharray={2 * Math.PI * 20}
                      strokeDashoffset={2 * Math.PI * 20 * (1 - (c.cpuUsage || 0) / 100)}
                    />
                  </svg>
                  <span className="absolute text-[10px] font-mono font-bold text-zinc-200">{c.cpuUsage}%</span>
                </div>
                <span className="text-[10px] text-zinc-500 mt-1 font-semibold">CPU</span>
              </div>
              <div className="flex flex-col items-center">
                <div className="relative w-12 h-12 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle cx="24" cy="24" r="20" className="stroke-zinc-800" strokeWidth="3" fill="transparent" />
                    <circle cx="24" cy="24" r="20"
                      className="stroke-purple-500"
                      strokeWidth="3"
                      fill="transparent"
                      strokeDasharray={2 * Math.PI * 20}
                      strokeDashoffset={2 * Math.PI * 20 * (1 - (c.memUsage || 0) / 100)}
                    />
                  </svg>
                  <span className="absolute text-[10px] font-mono font-bold text-zinc-200">{c.memUsage}%</span>
                </div>
                <span className="text-[10px] text-zinc-500 mt-1 font-semibold">Memory</span>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Tabs list & filtering toolbars */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border">
          <div className="flex gap-2">
            {(['pods', 'deployments', 'services', 'nodes', 'events'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); setSearch(''); }}
                className={cn(
                  'px-4 py-2 text-xs font-semibold uppercase tracking-wider border-b-2 transition-all',
                  activeTab === tab
                    ? 'border-primary text-primary'
                    : 'border-transparent text-zinc-500 hover:text-zinc-300'
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pb-2">
            <div className="relative w-48">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={`Search ${activeTab}...`}
                className="input-base pl-8 py-1 text-xs"
              />
            </div>
            {activeTab !== 'nodes' && activeTab !== 'events' && (
              <div className="flex items-center gap-1 bg-zinc-900 border border-border rounded-lg p-1 text-xs">
                <ListFilter className="w-3 h-3 text-zinc-500 ml-1" />
                {namespaces.map(ns => (
                  <button
                    key={ns}
                    onClick={() => setNamespaceFilter(ns)}
                    className={cn(
                      'px-2 py-0.5 rounded-md font-medium text-[10px]',
                      namespaceFilter === ns ? 'bg-zinc-700 text-white' : 'text-zinc-500 hover:text-zinc-300'
                    )}
                  >
                    {ns}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Tab Workloads */}
        <div className="bg-card border border-border rounded-xl overflow-hidden min-h-[300px]">
          {/* PODS TAB */}
          {activeTab === 'pods' && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pod Name</th>
                  <th>Namespace</th>
                  <th>Status</th>
                  <th>Ready</th>
                  <th>Restarts</th>
                  <th>CPU Usage / Req</th>
                  <th>Mem Usage / Req</th>
                  <th>Node</th>
                  <th>Age</th>
                </tr>
              </thead>
              <tbody>
                {pods
                  .filter(p => (namespaceFilter === 'ALL' || p.namespace === namespaceFilter) && p.name.includes(search))
                  .map(pod => (
                    <tr key={pod.name}>
                      <td className="font-mono text-xs text-zinc-200 font-bold">{pod.name}</td>
                      <td><span className="badge badge-muted">{pod.namespace}</span></td>
                      <td>
                        <span className={cn(
                          'badge',
                          pod.status === 'Running' ? 'badge-success' :
                          pod.status === 'Pending' ? 'badge-warning' : 'badge-critical'
                        )}>
                          {pod.status}
                        </span>
                      </td>
                      <td className="text-xs text-zinc-400">{pod.ready}</td>
                      <td className="text-xs text-zinc-400">{pod.restarts}</td>
                      <td className="text-xs text-zinc-400 font-mono">{pod.cpuUsage} / {pod.cpuRequest}</td>
                      <td className="text-xs text-zinc-400 font-mono">{pod.memUsage} / {pod.memRequest}</td>
                      <td className="text-xs text-zinc-500 font-mono">{pod.node}</td>
                      <td className="text-xs text-zinc-500">{pod.age}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {/* DEPLOYMENTS TAB */}
          {activeTab === 'deployments' && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Deployment Name</th>
                  <th>Namespace</th>
                  <th>Ready Replicas</th>
                  <th>Up-to-Date</th>
                  <th>Available</th>
                  <th>Strategy</th>
                  <th>Container Image</th>
                  <th>Age</th>
                </tr>
              </thead>
              <tbody>
                {deployments
                  .filter(d => (namespaceFilter === 'ALL' || d.namespace === namespaceFilter) && d.name.includes(search))
                  .map(d => (
                    <tr key={d.name}>
                      <td className="font-mono text-xs text-zinc-200 font-bold">{d.name}</td>
                      <td><span className="badge badge-muted">{d.namespace}</span></td>
                      <td>
                        <span className={cn(
                          'font-mono text-xs font-bold',
                          d.ready.split('/')[0] === d.ready.split('/')[1] ? 'text-green-400' : 'text-yellow-500'
                        )}>
                          {d.ready}
                        </span>
                      </td>
                      <td className="text-xs text-zinc-400 font-mono">{d.upToDate}</td>
                      <td className="text-xs text-zinc-400 font-mono">{d.available}</td>
                      <td className="text-xs text-zinc-400">{d.strategy}</td>
                      <td className="text-xs text-cyan-400 font-mono">{d.image}</td>
                      <td className="text-xs text-zinc-500">{d.age}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {/* SERVICES TAB */}
          {activeTab === 'services' && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Service Name</th>
                  <th>Namespace</th>
                  <th>Type</th>
                  <th>Cluster IP</th>
                  <th>External IP</th>
                  <th>Ports</th>
                  <th>Age</th>
                </tr>
              </thead>
              <tbody>
                {services
                  .filter(s => (namespaceFilter === 'ALL' || s.namespace === namespaceFilter) && s.name.includes(search))
                  .map(s => (
                    <tr key={s.name}>
                      <td className="font-mono text-xs text-zinc-200 font-bold">{s.name}</td>
                      <td><span className="badge badge-muted">{s.namespace}</span></td>
                      <td><span className="badge badge-muted">{s.type}</span></td>
                      <td className="text-xs text-zinc-400 font-mono">{s.clusterIP}</td>
                      <td className="text-xs text-zinc-400 font-mono">{s.externalIP || '-'}</td>
                      <td className="text-xs text-zinc-400 font-mono">{s.ports}</td>
                      <td className="text-xs text-zinc-500">{s.age}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {/* NODES TAB */}
          {activeTab === 'nodes' && (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Node Name</th>
                  <th>Status</th>
                  <th>Roles</th>
                  <th>CPU Usage</th>
                  <th>Memory Usage</th>
                  <th>OS Image</th>
                  <th>IP</th>
                  <th>Kubelet Version</th>
                  <th>Age</th>
                </tr>
              </thead>
              <tbody>
                {nodes
                  .filter(n => n.name.includes(search))
                  .map(n => (
                    <tr key={n.name}>
                      <td className="font-mono text-xs text-zinc-200 font-bold">{n.name}</td>
                      <td><span className="badge badge-success">{n.status}</span></td>
                      <td><span className="badge badge-muted">{n.roles}</span></td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-zinc-800 h-1.5 rounded-full overflow-hidden shrink-0">
                            <div className="bg-blue-500 h-full" style={{ width: `${n.cpuUsage}%` }} />
                          </div>
                          <span className="text-xs text-zinc-400 font-mono">{n.cpuUsage}%</span>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="w-16 bg-zinc-800 h-1.5 rounded-full overflow-hidden shrink-0">
                            <div className="bg-purple-500 h-full" style={{ width: `${n.memUsage}%` }} />
                          </div>
                          <span className="text-xs text-zinc-400 font-mono">{n.memUsage}%</span>
                        </div>
                      </td>
                      <td className="text-xs text-zinc-400">{n.os}</td>
                      <td className="text-xs text-zinc-400 font-mono">{n.internalIP}</td>
                      <td className="text-xs text-zinc-500 font-mono">{n.version}</td>
                      <td className="text-xs text-zinc-500">{n.age}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}

          {/* EVENTS TAB */}
          {activeTab === 'events' && (
            <div className="divide-y divide-zinc-800">
              {events
                .filter(e => e.message.includes(search) || e.reason.includes(search))
                .map((e, index) => (
                  <div key={index} className="p-4 flex items-start gap-4 hover:bg-zinc-800/10 transition-colors">
                    <div className={cn(
                      'p-1.5 rounded-lg shrink-0 border',
                      e.type === 'Warning' ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-green-500/10 border-green-500/20 text-green-400'
                    )}>
                      {e.type === 'Warning' ? <AlertTriangle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-white">{e.reason}</p>
                        <span className="text-xs text-zinc-500">{e.age}</span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-1">{e.message}</p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[10px] text-zinc-500 font-mono">Obj: {e.object}</span>
                        <span className="text-[10px] text-zinc-500">•</span>
                        <span className="badge badge-muted text-[10px] py-0 px-1.5">{e.namespace}</span>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
