import { PrismaClient } from '@prisma/client'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seeding...')

  // Clean existing data
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "Organization", "User", "OrganizationMember", "Server", "ServerMetric", "Incident", "IncidentEvent", "Alert", "AlertRule", "Log", "AiConversation", "AiMessage", "AiSettings", "GitIntegration", "Repository", "Deployment", "Integration", "AuditLog" CASCADE;`)

  // 1. Create Organization
  const org = await prisma.organization.create({
    data: {
      name: 'Acme Corp',
      slug: 'acme-corp',
      plan: 'PRO',
    }
  })
  console.log(`Created Organization: ${org.name}`)

  // 2. Create User
  const passwordHash = await bcrypt.hash('password123', 12)
  const user = await prisma.user.create({
    data: {
      email: 'admin@acme.com',
      name: 'John Doe',
      passwordHash,
      memberships: {
        create: {
          organizationId: org.id,
          role: 'ORG_ADMIN',
        }
      }
    }
  })
  console.log(`Created User: ${user.email}`)

  // 3. Create AI Settings
  await prisma.aiSettings.create({
    data: {
      organizationId: org.id,
      provider: 'OPENROUTER',
      model: 'poolside/laguna-xs-2.1:free',
      temperature: 0.3,
      maxTokens: 4096,
    }
  })

  // 4. Create Servers
  const s1 = await prisma.server.create({
    data: {
      name: 'prod-api-01',
      host: '10.0.1.10',
      port: 22,
      status: 'ONLINE',
      os: 'Ubuntu 22.04',
      region: 'us-east-1',
      tags: ['production', 'api'],
      organizationId: org.id,
    }
  })
  const s2 = await prisma.server.create({
    data: {
      name: 'prod-api-02',
      host: '10.0.1.11',
      port: 22,
      status: 'ONLINE',
      os: 'Ubuntu 22.04',
      region: 'us-east-1',
      tags: ['production', 'api'],
      organizationId: org.id,
    }
  })
  const s3 = await prisma.server.create({
    data: {
      name: 'prod-db-01',
      host: '10.0.2.10',
      port: 22,
      status: 'WARNING',
      os: 'Ubuntu 22.04',
      region: 'us-east-1',
      tags: ['production', 'database'],
      organizationId: org.id,
    }
  })
  const s4 = await prisma.server.create({
    data: {
      name: 'staging-01',
      host: '10.1.0.10',
      port: 22,
      status: 'ONLINE',
      os: 'Debian 11',
      region: 'eu-west-1',
      tags: ['staging'],
      organizationId: org.id,
    }
  })
  const s5 = await prisma.server.create({
    data: {
      name: 'worker-01',
      host: '10.0.3.10',
      port: 22,
      status: 'OFFLINE',
      os: 'CentOS 8',
      region: 'ap-southeast-1',
      tags: ['worker'],
      organizationId: org.id,
    }
  })
  console.log('Created Servers')

  // 5. Create Server Metrics
  const now = new Date()
  const servers = [s1, s2, s3, s4, s5]
  for (const s of servers) {
    const isOffline = s.status === 'OFFLINE'
    await prisma.serverMetric.create({
      data: {
        serverId: s.id,
        cpu: isOffline ? 0 : s.name === 'prod-db-01' ? 89 : Math.floor(Math.random() * 40) + 20,
        ram: isOffline ? 0 : s.name === 'prod-db-01' ? 28.1 : Math.floor(Math.random() * 8) + 4,
        ramTotal: s.name === 'prod-db-01' ? 32 : 16,
        disk: s.name === 'prod-db-01' ? 156 : Math.floor(Math.random() * 40) + 10,
        diskTotal: s.name === 'prod-db-01' ? 200 : 100,
        netIn: isOffline ? 0 : Math.floor(Math.random() * 200) + 50,
        netOut: isOffline ? 0 : Math.floor(Math.random() * 150) + 40,
        uptime: isOffline ? BigInt(0) : BigInt(Math.floor(Math.random() * 100000) + 500000),
        timestamp: now,
      }
    })
  }

  // 6. Create Incidents
  const i1 = await prisma.incident.create({
    data: {
      title: 'Database CPU spike causing API timeouts',
      description: 'Production database experiencing 89% CPU utilization, leading to query timeouts and 500 errors in the API layer.',
      severity: 'CRITICAL',
      status: 'INVESTIGATING',
      affectedServices: ['api', 'database'],
      rootCause: 'Unoptimized query in /api/analytics endpoint performing full table scan on events table (12M rows).',
      recommendedFix: 'Add composite index on (organization_id, created_at) columns. Estimated fix time: 15 minutes.',
      organizationId: org.id,
      timeline: {
        createMany: {
          data: [
            { type: 'CREATED', message: 'Incident created by automated monitoring', timestamp: new Date(Date.now() - 3600000) },
            { type: 'AI_ANALYSIS', message: 'AI identified root cause: missing database index on events table', timestamp: new Date(Date.now() - 3000000) }
          ]
        }
      }
    }
  })
  const i2 = await prisma.incident.create({
    data: {
      title: 'Worker container crash loop',
      description: 'worker-queue container is crash-looping with exit code 137 (OOM killed).',
      severity: 'HIGH',
      status: 'IDENTIFIED',
      affectedServices: ['worker', 'queue'],
      rootCause: 'Memory limit set too low (256MB). Job processing peaks at 400MB.',
      recommendedFix: 'Increase container memory limit to 512MB and add horizontal pod autoscaling.',
      organizationId: org.id,
    }
  })
  const i3 = await prisma.incident.create({
    data: {
      title: 'SSL certificate expiring in 3 days',
      description: 'Production SSL certificate for api.opspilot.ai expires on July 9th.',
      severity: 'MEDIUM',
      status: 'OPEN',
      affectedServices: ['api'],
      organizationId: org.id,
    }
  })
  console.log('Created Incidents')

  // 7. Create Alerts
  await prisma.alert.createMany({
    data: [
      { title: 'CPU Usage Critical', message: 'prod-db-01 CPU at 89% for 5 minutes', severity: 'CRITICAL', status: 'FIRING', source: 'prometheus', resource: 'prod-db-01', value: 89, threshold: 85, organizationId: org.id, createdAt: new Date(Date.now() - 1800000) },
      { title: 'Container Restarting', message: 'worker-queue has restarted 5 times in 10 minutes', severity: 'WARNING', status: 'FIRING', source: 'docker', resource: 'worker-queue', value: 5, threshold: 3, organizationId: org.id, createdAt: new Date(Date.now() - 2400000) },
      { title: 'High Memory Usage', message: 'prod-api-01 memory at 77%', severity: 'WARNING', status: 'FIRING', source: 'prometheus', resource: 'prod-api-01', value: 77, threshold: 75, organizationId: org.id, createdAt: new Date(Date.now() - 3600000) },
      { title: 'API Latency Spike', message: 'P95 latency exceeded 500ms', severity: 'WARNING', status: 'RESOLVED', source: 'prometheus', value: 520, threshold: 500, organizationId: org.id, createdAt: new Date(Date.now() - 7200000), resolvedAt: new Date(Date.now() - 6000000) },
    ]
  })
  console.log('Created Alerts')

  // 8. Create Logs
  const logMessages = [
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
  ]
  const services = ['api', 'worker', 'nginx', 'postgres', 'redis']
  const hosts = ['prod-api-01', 'prod-api-02', 'prod-db-01']
  const levels = ['INFO', 'INFO', 'INFO', 'WARN', 'ERROR', 'DEBUG']

  const logsData = Array.from({ length: 100 }, (_, i) => ({
    level: levels[Math.floor(Math.random() * levels.length)] as any,
    message: logMessages[Math.floor(Math.random() * logMessages.length)],
    service: services[Math.floor(Math.random() * services.length)],
    host: hosts[Math.floor(Math.random() * hosts.length)],
    traceId: `trace-${Math.random().toString(36).substring(2, 10)}`,
    organizationId: org.id,
    timestamp: new Date(Date.now() - i * 30000)
  }))

  await prisma.log.createMany({ data: logsData })
  console.log('Created Logs')

  // 9. Git integrations & deployments
  const gitInt = await prisma.gitIntegration.create({
    data: {
      provider: 'GITHUB',
      accessToken: 'gho_dummy_token',
      organizationId: org.id,
      repositories: {
        create: {
          externalId: 'ext_1',
          name: 'opspilot-api',
          fullName: 'acme/opspilot-api',
          url: 'https://github.com/acme/opspilot-api',
          defaultBranch: 'main',
          isPrivate: true,
          language: 'TypeScript',
          stars: 24,
          deployments: {
            createMany: {
              data: [
                { environment: 'PRODUCTION', status: 'SUCCESS', commitSha: 'a1b2c3d', commitMessage: 'fix: resolve database connection pooling issue', branch: 'main', triggeredBy: 'John Doe', duration: 142, createdAt: new Date(Date.now() - 3600000), completedAt: new Date(Date.now() - 3458000) },
                { environment: 'STAGING', status: 'SUCCESS', commitSha: 'b2c3d4e', commitMessage: 'feat: add AI tool approval flow', branch: 'feature/ai-tools', triggeredBy: 'Jane Smith', duration: 89, createdAt: new Date(Date.now() - 7200000), completedAt: new Date(Date.now() - 7111000) }
              ]
            }
          }
        }
      }
    }
  })
  console.log('Created Git Integrations and Deployments')

  // 10. Integrations status
  const defaultIntegrations = [
    { name: 'Docker', slug: 'docker', status: 'CONNECTED' },
    { name: 'GitHub', slug: 'github', status: 'CONNECTED' },
    { name: 'PostgreSQL', slug: 'postgresql', status: 'CONNECTED' },
    { name: 'Redis', slug: 'redis', status: 'CONNECTED' },
    { name: 'Prometheus', slug: 'prometheus', status: 'CONNECTED' },
    { name: 'Slack', slug: 'slack', status: 'CONNECTED' },
    { name: 'GitLab', slug: 'gitlab', status: 'DISCONNECTED' },
    { name: 'Grafana', slug: 'grafana', status: 'DISCONNECTED' },
    { name: 'Loki', slug: 'loki', status: 'DISCONNECTED' },
  ]
  await prisma.integration.createMany({
    data: defaultIntegrations.map(int => ({
      slug: int.slug,
      status: int.status,
      organizationId: org.id,
    }))
  })

  // 11. Audit logs
  const auditActions = ['LOGIN', 'DEPLOYMENT_TRIGGERED', 'CONTAINER_RESTARTED', 'AI_QUERY', 'ALERT_RULE_CREATED', 'USER_INVITED']
  const auditResources = ['auth', 'deployment', 'container', 'ai', 'alert', 'user']
  await prisma.auditLog.createMany({
    data: Array.from({ length: 30 }, (_, i) => ({
      action: auditActions[Math.floor(Math.random() * auditActions.length)],
      resource: auditResources[Math.floor(Math.random() * auditResources.length)],
      resourceId: `res-${Math.random().toString(36).substring(2, 8)}`,
      userId: user.id,
      ipAddress: `192.168.1.${Math.floor(Math.random() * 254) + 1}`,
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
      organizationId: org.id,
      timestamp: new Date(Date.now() - i * 1800000),
    }))
  })
  console.log('Created Audit Logs')

  console.log('🎉 Database seeding complete!')
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
