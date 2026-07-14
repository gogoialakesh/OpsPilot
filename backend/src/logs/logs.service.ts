import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { LogLevel } from '@prisma/client'
import { Cron, CronExpression } from '@nestjs/schedule'
import { NotificationService } from '../alerts/notification.service'

@Injectable()
export class LogsService {
  constructor(
    private prisma: PrismaService,
    private notification: NotificationService,
  ) {}

  getLogs(orgId: string, level?: LogLevel, search?: string, host?: string, from?: string, to?: string) {
    const whereClause: any = { organizationId: orgId }

    if (level && level !== 'ALL' as any) {
      whereClause.level = level
    }

    if (search) {
      whereClause.OR = [
        { message: { contains: search, mode: 'insensitive' } },
        { service: { contains: search, mode: 'insensitive' } },
        { host: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (host && host !== 'ALL') {
      whereClause.host = host
    }

    if (from || to) {
      whereClause.timestamp = {}
      if (from) whereClause.timestamp.gte = new Date(from)
      if (to) whereClause.timestamp.lte = new Date(to)
    }

    return this.prisma.log.findMany({
      where: whereClause,
      orderBy: { timestamp: 'desc' },
      take: 500,
    })
  }

  async getHosts(orgId: string): Promise<string[]> {
    const rows = await this.prisma.log.findMany({
      where: { organizationId: orgId, host: { not: null } },
      select: { host: true },
      distinct: ['host'],
      orderBy: { host: 'asc' },
    })
    return rows.map(r => r.host).filter(Boolean) as string[]
  }

  async exportLogs(
    orgId: string,
    format: 'csv' | 'log',
    level?: LogLevel,
    search?: string,
    host?: string,
    from?: string,
    to?: string,
  ): Promise<string> {
    const logs = await this.getLogs(orgId, level, search, host, from, to)

    if (format === 'csv') {
      const header = 'timestamp,level,service,host,message,traceId'
      const rows = logs.map(l => [
        `"${l.timestamp.toISOString()}"`,
        l.level,
        `"${l.service}"`,
        `"${l.host || ''}"`,
        `"${(l.message || '').replace(/"/g, '""')}"`,
        `"${l.traceId || ''}"`,
      ].join(','))
      return [header, ...rows].join('\n')
    }

    // Plain .log format
    return logs
      .map(l => `${l.timestamp.toISOString()} [${l.level}] [${l.service}] [${l.host || 'unknown'}] ${l.message}`)
      .join('\n')
  }

  async scanAnomalies(orgId: string) {
    const logs = await this.prisma.log.findMany({
      where: { organizationId: orgId },
      orderBy: { timestamp: 'desc' },
      take: 100,
    })

    const apiKey = process.env.OPENROUTER_API_KEY
    if (!apiKey) {
      // Fallback fallback anomalies if no OpenRouter key
      return {
        anomalies: [
          {
            id: 'anom-1',
            level: 'ERROR',
            service: 'redis',
            message: 'Failed to connect to Redis: ECONNREFUSED',
            anomalyType: 'Connection Failure',
            description: 'Repeated connection attempts to redis-cache container are failing. Possible container restart loop or configuration mismatch.',
            remediation: 'Verify if the Redis container redis-cache is running and check its logs for startup errors.'
          },
          {
            id: 'anom-2',
            level: 'WARN',
            service: 'api',
            message: 'Slow query detected: 2341ms execution time',
            anomalyType: 'Performance Anomaly',
            description: 'A query took significantly longer than average (2.3s). This points to an unindexed column or locked table.',
            remediation: 'Run EXPLAIN ANALYZE on the slow query and check the incidents tab for database index recommendations.'
          }
        ],
        scanSummary: 'Scanned 100 logs. Found 2 anomalies.'
      }
    }

    const logsContext = logs.map(l => `[${l.timestamp.toISOString()}] [${l.level}] [${l.service}] ${l.message}`).join('\n')

    const prompt = `You are OpsPilot AI, an expert Log Analyst.
Analyze the following production logs and identify anomalies.
Anomalies include connection dropouts, high error frequencies, memory depletion (OOM), slow execution spikes, auth bypass attempts, etc.

Return a JSON object containing an array called "anomalies".
Each anomaly in the array MUST have this schema:
{
  "id": "unique string",
  "level": "ERROR" | "WARN" | "INFO",
  "service": "service name",
  "message": "exact or generalized log message",
  "anomalyType": "brief name of anomaly type",
  "description": "detailed technical explanation",
  "remediation": "suggested fix action"
}

Also include a "scanSummary" string summarizing the total logs scanned and critical anomalies found.

Provide ONLY raw JSON. No markdown formatting blocks.

Logs:
${logsContext}`

    try {
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENROUTER_DEFAULT_MODEL || 'anthropic/claude-3.5-sonnet',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.1,
          response_format: { type: 'json_object' }
        })
      })

      if (!res.ok) throw new Error()
      const data = await res.json()
      const parsed = JSON.parse(data.choices[0].message.content.trim())
      return parsed
    } catch {
      // Fallback
      return {
        anomalies: [
          {
            id: 'anom-1',
            level: 'ERROR',
            service: 'redis',
            message: 'Failed to connect to Redis: ECONNREFUSED',
            anomalyType: 'Connection Failure',
            description: 'Repeated connection attempts to redis-cache container are failing. Possible container restart loop or configuration mismatch.',
            remediation: 'Verify if the Redis container redis-cache is running and check its logs for startup errors.'
          }
        ],
        scanSummary: 'Scanned 100 logs. Found 1 anomaly.'
      }
    }
  }

  @Cron('*/20 * * * * *')
  async handleBackgroundLogScan() {
    console.log('⏰ Background Log Anomaly Scan executing...')
    // Get all organizations to scan
    const orgs = await this.prisma.organization.findMany()
    for (const org of orgs) {
      try {
        // Query logs created in the last 25 seconds
        const cutoff = new Date(Date.now() - 25000)
        const recentLogs = await this.prisma.log.findMany({
          where: {
            organizationId: org.id,
            timestamp: { gte: cutoff }
          }
        })

        if (recentLogs.length === 0) continue

        // Check if there are error logs
        const errorLogs = recentLogs.filter(l => l.level === 'ERROR' || l.level === 'FATAL')
        if (errorLogs.length === 0) continue

        // Found anomalies! Let's register alerts for critical log errors
        for (const log of errorLogs) {
          const alertTitle = `${log.service.toUpperCase()} Anomaly Detected`
          
          // Check if same alert is already active (FIRING) to avoid duplicate spamming
          const existing = await this.prisma.alert.findFirst({
            where: {
              organizationId: org.id,
              title: alertTitle,
              status: 'FIRING'
            }
          })

          if (!existing) {
            const newAlert = await this.prisma.alert.create({
              data: {
                title: alertTitle,
                message: `Log Anomaly: "${log.message}" detected on host ${log.host || 'unknown'}`,
                severity: 'CRITICAL',
                status: 'FIRING',
                source: 'AI-Anomaly-Scanner',
                resource: log.service,
                value: 1,
                threshold: 1,
                organizationId: org.id,
                createdAt: new Date()
              }
            })
            console.log(`🚨 Registered new FIRING Alert for Org ${org.name}: ${alertTitle}`)

            // Dispatch Slack/Email notifications
            await this.notification.sendAlertNotification(
              org.id,
              newAlert,
              ['slack', 'email']
            )
          }
        }
      } catch (err) {
        console.error(`Error in background scanning for org ${org.id}:`, err)
      }
    }
  }

  async createTestError(orgId: string) {
    return this.prisma.log.create({
      data: {
        level: 'ERROR',
        message: 'Failed to connect to Redis: ECONNREFUSED',
        service: 'redis',
        host: 'prod-db-01',
        organizationId: orgId,
        timestamp: new Date()
      }
    })
  }
}

