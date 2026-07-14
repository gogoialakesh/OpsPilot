import { generateMockTimeSeries } from './utils'
import type { Server, Container, Incident, Alert, LogEntry, Repository, Deployment, Integration, AuditLog, DashboardStats } from '@/types'

export const mockStats: DashboardStats = {
  activeServers: 24,
  runningContainers: 148,
  cpuUsage: 67.4,
  memoryUsage: 71.2,
  diskUsage: 54.8,
  activeAlerts: 3,
  monthlyAiCost: 128.50,
  deploymentsToday: 12,
  trends: { activeServers: 2, runningContainers: 8, cpuUsage: 3.2, memoryUsage: -1.4, activeAlerts: -1 }
}

export const mockCpuData = generateMockTimeSeries(30, 20, 90, 'stable')
export const mockMemoryData = generateMockTimeSeries(30, 50, 85, 'up')
export const mockNetworkInData = generateMockTimeSeries(30, 10, 800, 'stable')
export const mockNetworkOutData = generateMockTimeSeries(30, 5, 400, 'stable')
export const mockLatencyData = generateMockTimeSeries(30, 10, 200, 'stable')

export const mockDeploymentHistory = Array.from({ length: 7 }, (_, i) => ({
  day: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i],
  success: Math.floor(Math.random() * 8) + 2,
  failed: Math.floor(Math.random() * 2),
}))

export const mockIncidentTrend = Array.from({ length: 14 }, (_, i) => ({
  day: `Day ${i + 1}`,
  critical: Math.floor(Math.random() * 3),
  high: Math.floor(Math.random() * 5) + 1,
  medium: Math.floor(Math.random() * 8) + 2,
}))

export const mockServers: Server[] = [
  { id: 's1', name: 'prod-api-01', host: '10.0.1.10', status: 'ONLINE', os: 'Ubuntu 22.04', region: 'us-east-1', cpu: 67, ram: 12.4, ramTotal: 16, disk: 45, diskTotal: 100, network: { in: 120, out: 85 }, uptime: 1234567, tags: ['production', 'api'], lastSeen: new Date().toISOString() },
  { id: 's2', name: 'prod-api-02', host: '10.0.1.11', status: 'ONLINE', os: 'Ubuntu 22.04', region: 'us-east-1', cpu: 43, ram: 8.2, ramTotal: 16, disk: 38, diskTotal: 100, network: { in: 95, out: 62 }, uptime: 1234500, tags: ['production', 'api'], lastSeen: new Date().toISOString() },
  { id: 's3', name: 'prod-db-01', host: '10.0.2.10', status: 'WARNING', os: 'Ubuntu 22.04', region: 'us-east-1', cpu: 89, ram: 28.1, ramTotal: 32, disk: 78, diskTotal: 200, network: { in: 45, out: 120 }, uptime: 987654, tags: ['production', 'database'], lastSeen: new Date().toISOString() },
  { id: 's4', name: 'staging-01', host: '10.1.0.10', status: 'ONLINE', os: 'Debian 11', region: 'eu-west-1', cpu: 12, ram: 2.4, ramTotal: 8, disk: 22, diskTotal: 50, network: { in: 15, out: 8 }, uptime: 432100, tags: ['staging'], lastSeen: new Date().toISOString() },
  { id: 's5', name: 'worker-01', host: '10.0.3.10', status: 'OFFLINE', os: 'CentOS 8', region: 'ap-southeast-1', cpu: 0, ram: 0, ramTotal: 8, disk: 55, diskTotal: 100, network: { in: 0, out: 0 }, uptime: 0, tags: ['worker'], lastSeen: new Date(Date.now() - 3600000).toISOString() },
]

export const mockContainers: Container[] = [
  { id: 'c1', name: 'opspilot-api', image: 'opspilot/api:v2.4.1', status: 'RUNNING', cpu: 12.4, memory: 256, memoryLimit: 512, ports: ['3001:3001'], serverId: 's1', createdAt: new Date().toISOString(), restartCount: 0 },
  { id: 'c2', name: 'nginx-proxy', image: 'nginx:1.25-alpine', status: 'RUNNING', cpu: 0.8, memory: 24, memoryLimit: 128, ports: ['80:80','443:443'], serverId: 's1', createdAt: new Date().toISOString(), restartCount: 0 },
  { id: 'c3', name: 'redis-cache', image: 'redis:7-alpine', status: 'RUNNING', cpu: 2.1, memory: 48, memoryLimit: 256, ports: ['6379:6379'], serverId: 's2', createdAt: new Date().toISOString(), restartCount: 1 },
  { id: 'c4', name: 'postgres-main', image: 'postgres:16', status: 'RUNNING', cpu: 34.2, memory: 1024, memoryLimit: 2048, ports: ['5432:5432'], serverId: 's3', createdAt: new Date().toISOString(), restartCount: 0 },
  { id: 'c5', name: 'worker-queue', image: 'opspilot/worker:v1.2.0', status: 'RESTARTING', cpu: 0, memory: 64, memoryLimit: 256, ports: [], serverId: 's1', createdAt: new Date().toISOString(), restartCount: 5 },
  { id: 'c6', name: 'prometheus', image: 'prom/prometheus:v2.47', status: 'RUNNING', cpu: 3.6, memory: 180, memoryLimit: 512, ports: ['9090:9090'], serverId: 's2', createdAt: new Date().toISOString(), restartCount: 0 },
]

export const mockIncidents: Incident[] = [
  { id: 'i1', title: 'Database CPU spike causing API timeouts', description: 'Production database experiencing 89% CPU utilization, leading to query timeouts and 500 errors in the API layer.', severity: 'CRITICAL', status: 'INVESTIGATING', affectedServices: ['api', 'database'], rootCause: 'Unoptimized query in /api/analytics endpoint performing full table scan on events table (12M rows).', recommendedFix: 'Add composite index on (organization_id, created_at) columns. Estimated fix time: 15 minutes.', timeline: [{ id: 'e1', type: 'CREATED', message: 'Incident created by automated monitoring', timestamp: new Date(Date.now() - 3600000).toISOString() }, { id: 'e2', type: 'AI_ANALYSIS', message: 'AI identified root cause: missing database index on events table', timestamp: new Date(Date.now() - 3000000).toISOString() }], createdAt: new Date(Date.now() - 3600000).toISOString(), updatedAt: new Date().toISOString() },
  { id: 'i2', title: 'Worker container crash loop', description: 'worker-queue container is crash-looping with exit code 137 (OOM killed).', severity: 'HIGH', status: 'IDENTIFIED', affectedServices: ['worker', 'queue'], rootCause: 'Memory limit set too low (256MB). Job processing peaks at 400MB.', recommendedFix: 'Increase container memory limit to 512MB and add horizontal pod autoscaling.', timeline: [], createdAt: new Date(Date.now() - 7200000).toISOString(), updatedAt: new Date().toISOString() },
  { id: 'i3', title: 'SSL certificate expiring in 3 days', description: 'Production SSL certificate for api.opspilot.ai expires on July 9th.', severity: 'MEDIUM', status: 'OPEN', affectedServices: ['api'], timeline: [], createdAt: new Date(Date.now() - 86400000).toISOString(), updatedAt: new Date().toISOString() },
]

export const mockAlerts: Alert[] = [
  { id: 'a1', title: 'CPU Usage Critical', message: 'prod-db-01 CPU at 89% for 5 minutes', severity: 'CRITICAL', status: 'FIRING', source: 'prometheus', resource: 'prod-db-01', value: 89, threshold: 85, createdAt: new Date(Date.now() - 1800000).toISOString() },
  { id: 'a2', title: 'Container Restarting', message: 'worker-queue has restarted 5 times in 10 minutes', severity: 'WARNING', status: 'FIRING', source: 'docker', resource: 'worker-queue', value: 5, threshold: 3, createdAt: new Date(Date.now() - 2400000).toISOString() },
  { id: 'a3', title: 'High Memory Usage', message: 'prod-api-01 memory at 77%', severity: 'WARNING', status: 'FIRING', source: 'prometheus', resource: 'prod-api-01', value: 77, threshold: 75, createdAt: new Date(Date.now() - 3600000).toISOString() },
  { id: 'a4', title: 'API Latency Spike', message: 'P95 latency exceeded 500ms', severity: 'WARNING', status: 'RESOLVED', source: 'prometheus', value: 520, threshold: 500, createdAt: new Date(Date.now() - 7200000).toISOString(), resolvedAt: new Date(Date.now() - 6000000).toISOString() },
]

export const mockLogs: LogEntry[] = Array.from({ length: 50 }, (_, i) => ({
  id: `log-${i}`,
  timestamp: new Date(Date.now() - i * 15000).toISOString(),
  level: (['INFO','INFO','INFO','WARN','ERROR','DEBUG'] as const)[Math.floor(Math.random() * 6)],
  message: [
    'Request processed successfully in 42ms',
    'Database query executed: SELECT * FROM users WHERE org_id = $1',
    'Cache miss for key: session:abc123',
    'JWT token validated for user@example.com',
    'Failed to connect to Redis: ECONNREFUSED',
    'Slow query detected: 2341ms execution time',
    'New deployment triggered for opspilot-api:v2.4.2',
    'Container health check passed',
    'Rate limit exceeded for IP 203.0.113.42',
    'Webhook delivered to slack.com: 200 OK',
  ][Math.floor(Math.random() * 10)],
  service: ['api','worker','nginx','postgres','redis'][Math.floor(Math.random() * 5)],
  host: ['prod-api-01','prod-api-02','prod-db-01'][Math.floor(Math.random() * 3)],
  traceId: `trace-${Math.random().toString(36).substr(2, 8)}`,
}))

export const mockRepositories: Repository[] = [
  { id: 'r1', name: 'opspilot-api', fullName: 'acme/opspilot-api', provider: 'GITHUB', url: 'https://github.com/acme/opspilot-api', defaultBranch: 'main', isPrivate: true, language: 'TypeScript', stars: 24, lastCommit: { sha: 'a1b2c3d', message: 'fix: resolve database connection pooling issue', author: 'John Doe', authorEmail: 'john@acme.com', timestamp: new Date(Date.now() - 3600000).toISOString(), branch: 'main' } },
  { id: 'r2', name: 'opspilot-frontend', fullName: 'acme/opspilot-frontend', provider: 'GITHUB', url: 'https://github.com/acme/opspilot-frontend', defaultBranch: 'main', isPrivate: true, language: 'TypeScript', stars: 18 },
  { id: 'r3', name: 'infra-configs', fullName: 'acme/infra-configs', provider: 'GITLAB', url: 'https://gitlab.com/acme/infra-configs', defaultBranch: 'master', isPrivate: true, language: 'HCL', stars: 5 },
]

export const mockDeployments: Deployment[] = [
  { id: 'd1', repositoryId: 'r1', environment: 'PRODUCTION', status: 'SUCCESS', commitSha: 'a1b2c3d', commitMessage: 'fix: resolve database connection pooling issue', branch: 'main', triggeredBy: 'John Doe', duration: 142, createdAt: new Date(Date.now() - 3600000).toISOString(), completedAt: new Date(Date.now() - 3458000).toISOString() },
  { id: 'd2', repositoryId: 'r1', environment: 'STAGING', status: 'SUCCESS', commitSha: 'b2c3d4e', commitMessage: 'feat: add AI tool approval flow', branch: 'feature/ai-tools', triggeredBy: 'Jane Smith', duration: 89, createdAt: new Date(Date.now() - 7200000).toISOString(), completedAt: new Date(Date.now() - 7111000).toISOString() },
  { id: 'd3', repositoryId: 'r2', environment: 'PRODUCTION', status: 'FAILED', commitSha: 'c3d4e5f', commitMessage: 'refactor: update dashboard charts', branch: 'main', triggeredBy: 'Bob Wilson', createdAt: new Date(Date.now() - 10800000).toISOString() },
]

export const mockIntegrations: Integration[] = [
  { id: 'int1', name: 'Docker', slug: 'docker', category: 'CONTAINER', status: 'CONNECTED', logo: '🐳', description: 'Monitor Docker containers and images', connectedAt: new Date(Date.now() - 86400000 * 30).toISOString() },
  { id: 'int2', name: 'GitHub', slug: 'github', category: 'GIT', status: 'CONNECTED', logo: '🐙', description: 'Sync repositories, PRs, and deployments', connectedAt: new Date(Date.now() - 86400000 * 25).toISOString() },
  { id: 'int3', name: 'PostgreSQL', slug: 'postgresql', category: 'DATABASE', status: 'CONNECTED', logo: '🐘', description: 'Monitor queries, connections, and performance', connectedAt: new Date(Date.now() - 86400000 * 20).toISOString() },
  { id: 'int4', name: 'Redis', slug: 'redis', category: 'DATABASE', status: 'CONNECTED', logo: '⚡', description: 'Track cache hits, memory, and latency', connectedAt: new Date(Date.now() - 86400000 * 18).toISOString() },
  { id: 'int5', name: 'Prometheus', slug: 'prometheus', category: 'OBSERVABILITY', status: 'CONNECTED', logo: '🔥', description: 'Scrape and store time-series metrics', connectedAt: new Date(Date.now() - 86400000 * 15).toISOString() },
  { id: 'int6', name: 'Slack', slug: 'slack', category: 'NOTIFICATION', status: 'CONNECTED', logo: '💬', description: 'Send alerts and notifications to Slack channels', connectedAt: new Date(Date.now() - 86400000 * 10).toISOString() },
  { id: 'int7', name: 'GitLab', slug: 'gitlab', category: 'GIT', status: 'DISCONNECTED', logo: '🦊', description: 'Sync GitLab repositories and CI/CD pipelines', config: undefined },
  { id: 'int8', name: 'Grafana', slug: 'grafana', category: 'OBSERVABILITY', status: 'DISCONNECTED', logo: '📊', description: 'Import and export Grafana dashboards', config: undefined },
  { id: 'int9', name: 'Loki', slug: 'loki', category: 'OBSERVABILITY', status: 'DISCONNECTED', logo: '📝', description: 'Aggregate and query application logs', config: undefined },
  { id: 'int10', name: 'Discord', slug: 'discord', category: 'NOTIFICATION', status: 'DISCONNECTED', logo: '🎮', description: 'Send alerts to Discord channels', config: undefined },
  { id: 'int11', name: 'MySQL', slug: 'mysql', category: 'DATABASE', status: 'DISCONNECTED', logo: '🗄️', description: 'Monitor MySQL databases and slow queries', config: undefined },
  { id: 'int12', name: 'MongoDB', slug: 'mongodb', category: 'DATABASE', status: 'PENDING', logo: '🍃', description: 'Monitor MongoDB collections and operations', config: undefined },
]

export const mockAuditLogs: AuditLog[] = Array.from({ length: 30 }, (_, i) => ({
  id: `audit-${i}`,
  action: ['LOGIN','DEPLOYMENT_TRIGGERED','CONTAINER_RESTARTED','AI_QUERY','ALERT_RULE_CREATED','USER_INVITED','INTEGRATION_CONNECTED','SETTINGS_UPDATED'][Math.floor(Math.random() * 8)],
  resource: ['auth','deployment','container','ai','alert','user','integration','settings'][Math.floor(Math.random() * 8)],
  resourceId: `res-${Math.random().toString(36).substr(2, 6)}`,
  userId: 'u1',
  metadata: {},
  ipAddress: `192.168.1.${Math.floor(Math.random() * 254) + 1}`,
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
  timestamp: new Date(Date.now() - i * 1800000).toISOString(),
}))

export const mockActivity = [
  { id: '1', type: 'deployment', title: 'Deployment succeeded', description: 'opspilot-api v2.4.1 deployed to production', icon: '🚀', color: 'text-green-400', timestamp: new Date(Date.now() - 1800000).toISOString() },
  { id: '2', type: 'incident', title: 'Incident created', description: 'Database CPU spike causing API timeouts', icon: '🚨', color: 'text-red-400', timestamp: new Date(Date.now() - 3600000).toISOString() },
  { id: '3', type: 'alert', title: 'Alert resolved', description: 'API latency returned to normal (42ms)', icon: '✅', color: 'text-green-400', timestamp: new Date(Date.now() - 5400000).toISOString() },
  { id: '4', type: 'ai', title: 'AI analysis complete', description: 'Root cause identified for incident #i1', icon: '🤖', color: 'text-blue-400', timestamp: new Date(Date.now() - 7200000).toISOString() },
  { id: '5', type: 'user', title: 'User joined', description: 'alice@acme.com accepted invitation', icon: '👤', color: 'text-purple-400', timestamp: new Date(Date.now() - 10800000).toISOString() },
  { id: '6', type: 'container', title: 'Container restarted', description: 'worker-queue restarted (exit code 137)', icon: '🐳', color: 'text-yellow-400', timestamp: new Date(Date.now() - 14400000).toISOString() },
]
