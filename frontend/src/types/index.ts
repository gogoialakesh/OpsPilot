// ─── Auth & Users ────────────────────────────────────────────────────────────

export type UserRole = 'SUPER_ADMIN' | 'ORG_ADMIN' | 'DEVELOPER' | 'DEVOPS_ENGINEER' | 'VIEWER'

export interface User {
  id: string
  email: string
  name: string
  avatar?: string
  role: UserRole
  organizationId: string
  emailVerified: boolean
  createdAt: string
}

export interface Organization {
  id: string
  name: string
  slug: string
  logo?: string
  plan: 'FREE' | 'PRO' | 'ENTERPRISE'
  createdAt: string
}

export interface AuthState {
  user: User | null
  organization: Organization | null
  accessToken: string | null
  isAuthenticated: boolean
}

// ─── Infrastructure ──────────────────────────────────────────────────────────

export type ServerStatus = 'ONLINE' | 'OFFLINE' | 'WARNING' | 'MAINTENANCE'
export type ContainerStatus = 'RUNNING' | 'STOPPED' | 'RESTARTING' | 'PAUSED' | 'EXITED'
export type PodStatus = 'Running' | 'Pending' | 'Failed' | 'Succeeded' | 'Unknown'

export interface Server {
  id: string
  name: string
  host: string
  status: ServerStatus
  os: string
  region: string
  cpu: number
  ram: number
  ramTotal: number
  disk: number
  diskTotal: number
  network: { in: number; out: number }
  uptime: number
  tags: string[]
  lastSeen: string
}

export interface Container {
  id: string
  name: string
  image: string
  status: ContainerStatus
  cpu: number
  memory: number
  memoryLimit: number
  ports: string[]
  serverId: string
  createdAt: string
  restartCount: number
}

export interface KubernetesCluster {
  id: string
  name: string
  version: string
  status: 'HEALTHY' | 'DEGRADED' | 'UNREACHABLE'
  nodes: number
  pods: number
  services: number
  region: string
  provider: 'EKS' | 'GKE' | 'AKS' | 'OTHER'
  cpuUsage?: number
  memUsage?: number
  podsRunning?: number
  podsPending?: number
  podsFailed?: number
}

export interface KubernetesPod {
  name: string
  namespace: string
  status: PodStatus
  ready: string
  restarts: number
  age: string
  node: string
  cpuRequest: string
  memRequest: string
  cpuUsage?: string
  memUsage?: string
  labels?: Record<string, string>
}

export interface KubernetesDeployment {
  name: string
  namespace: string
  ready: string
  upToDate: number
  available: number
  age: string
  image: string
  strategy: 'RollingUpdate' | 'Recreate'
}

export interface KubernetesService {
  name: string
  namespace: string
  type: 'ClusterIP' | 'NodePort' | 'LoadBalancer' | 'ExternalName'
  clusterIP: string
  externalIP?: string
  ports: string
  age: string
}

export interface KubernetesEvent {
  type: 'Normal' | 'Warning'
  reason: string
  object: string
  message: string
  count: number
  age: string
  namespace: string
}

export interface KubernetesNode {
  name: string
  status: 'Ready' | 'NotReady' | 'SchedulingDisabled'
  roles: string
  age: string
  version: string
  internalIP: string
  os: string
  cpu: string
  memory: string
  cpuUsage: number
  memUsage: number
}


// ─── Metrics ─────────────────────────────────────────────────────────────────

export interface MetricPoint {
  time: string
  value: number
}

export interface MetricSeries {
  name: string
  data: MetricPoint[]
  color?: string
}

export interface DashboardStats {
  activeServers: number
  runningContainers: number
  cpuUsage: number
  memoryUsage: number
  diskUsage: number
  activeAlerts: number
  monthlyAiCost: number
  deploymentsToday: number
  trends: {
    activeServers: number
    runningContainers: number
    cpuUsage: number
    memoryUsage: number
    activeAlerts: number
  }
}

// ─── Incidents ───────────────────────────────────────────────────────────────

export type IncidentSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW'
export type IncidentStatus = 'OPEN' | 'INVESTIGATING' | 'IDENTIFIED' | 'MONITORING' | 'RESOLVED'

export interface Incident {
  id: string
  title: string
  description: string
  severity: IncidentSeverity
  status: IncidentStatus
  assigneeId?: string
  assignee?: User
  rootCause?: string
  recommendedFix?: string
  rcaReport?: string
  affectedServices: string[]
  timeline: IncidentEvent[]
  createdAt: string
  updatedAt: string
  resolvedAt?: string
}

export interface IncidentEvent {
  id: string
  type: 'CREATED' | 'STATUS_CHANGED' | 'ASSIGNED' | 'COMMENTED' | 'AI_ANALYSIS' | 'RESOLVED'
  message: string
  userId?: string
  user?: User
  timestamp: string
}

// ─── Alerts ──────────────────────────────────────────────────────────────────

export type AlertSeverity = 'CRITICAL' | 'WARNING' | 'INFO'
export type AlertStatus = 'FIRING' | 'RESOLVED' | 'SILENCED'

export interface Alert {
  id: string
  title: string
  message: string
  severity: AlertSeverity
  status: AlertStatus
  source: string
  resource?: string
  value?: number
  threshold?: number
  createdAt: string
  resolvedAt?: string
}

export interface AlertRule {
  id: string
  name: string
  metric: string
  condition: 'GT' | 'LT' | 'EQ' | 'GTE' | 'LTE'
  threshold: number
  severity: AlertSeverity
  enabled: boolean
  channels: string[]
}

// ─── Logs ────────────────────────────────────────────────────────────────────

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL'

export interface LogEntry {
  id: string
  timestamp: string
  level: LogLevel
  message: string
  service: string
  host?: string
  traceId?: string
  spanId?: string
  meta?: Record<string, unknown>
}

// ─── AI ──────────────────────────────────────────────────────────────────────

export type AIProvider = 'OPENROUTER' | 'OPENAI' | 'GEMINI' | 'CLAUDE' | 'OLLAMA'

export interface AIConversation {
  id: string
  title: string
  messages: AIMessage[]
  createdAt: string
  updatedAt: string
}

export interface AIMessage {
  id: string
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string
  toolCalls?: AIToolCall[]
  toolResults?: AIToolResult[]
  timestamp: string
}

export interface AIToolCall {
  id: string
  name: string
  description: string
  parameters: Record<string, unknown>
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXECUTED'
}

export interface AIToolResult {
  toolCallId: string
  result: unknown
  error?: string
}

export interface AISettings {
  provider: AIProvider
  model: string
  apiKey?: string
  temperature: number
  maxTokens: number
  baseUrl?: string
}

// ─── Git ─────────────────────────────────────────────────────────────────────

export type GitProvider = 'GITHUB' | 'GITLAB' | 'BITBUCKET'

export interface Repository {
  id: string
  name: string
  fullName: string
  provider: GitProvider
  url: string
  defaultBranch: string
  isPrivate: boolean
  language?: string
  stars: number
  lastCommit?: GitCommit
}

export interface GitCommit {
  sha: string
  message: string
  author: string
  authorEmail: string
  timestamp: string
  branch: string
}

export interface Deployment {
  id: string
  repositoryId: string
  environment: 'PRODUCTION' | 'STAGING' | 'DEVELOPMENT' | 'PREVIEW'
  status: 'PENDING' | 'BUILDING' | 'DEPLOYING' | 'SUCCESS' | 'FAILED' | 'CANCELLED'
  commitSha: string
  commitMessage: string
  branch: string
  triggeredBy: string
  duration?: number
  createdAt: string
  completedAt?: string
}

// ─── Integrations ────────────────────────────────────────────────────────────

export type IntegrationCategory = 'CONTAINER' | 'GIT' | 'DATABASE' | 'OBSERVABILITY' | 'NOTIFICATION'
export type IntegrationStatus = 'CONNECTED' | 'DISCONNECTED' | 'ERROR' | 'PENDING'

export interface Integration {
  id: string
  name: string
  slug: string
  category: IntegrationCategory
  status: IntegrationStatus
  logo: string
  description: string
  config?: Record<string, unknown>
  connectedAt?: string
}

// ─── Audit ───────────────────────────────────────────────────────────────────

export interface AuditLog {
  id: string
  action: string
  resource: string
  resourceId?: string
  userId: string
  user?: User
  metadata?: Record<string, unknown>
  ipAddress: string
  userAgent: string
  timestamp: string
}

// ─── Billing ─────────────────────────────────────────────────────────────────

export interface BillingPlan {
  id: string
  name: 'FREE' | 'PRO' | 'ENTERPRISE'
  price: number
  interval: 'MONTHLY' | 'YEARLY'
  seats: number
  storage: string
  apiCalls: number
  features: string[]
}

export interface Invoice {
  id: string
  amount: number
  currency: string
  status: 'PAID' | 'PENDING' | 'FAILED'
  description: string
  date: string
  pdfUrl?: string
}

// ─── Activity ────────────────────────────────────────────────────────────────

export interface ActivityItem {
  id: string
  type: string
  title: string
  description: string
  icon: string
  color: string
  timestamp: string
  user?: { name: string; avatar?: string }
}
