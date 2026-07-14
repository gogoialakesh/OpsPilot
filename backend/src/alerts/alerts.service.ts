import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { AuditService } from '../audit/audit.service'
import { NotificationService } from './notification.service'
import { Cron } from '@nestjs/schedule'

@Injectable()
export class AlertsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private notificationService: NotificationService,
  ) {}

  getAlerts(orgId: string) {
    return this.prisma.alert.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    })
  }

  async resolveAlert(id: string, orgId: string, userId?: string) {
    const alert = await this.prisma.alert.findFirst({
      where: { id, organizationId: orgId },
    })
    if (!alert) throw new NotFoundException('Alert not found')

    const updated = await this.prisma.alert.update({
      where: { id },
      data: {
        status: 'RESOLVED',
        resolvedAt: new Date(),
      },
    })

    if (userId) {
      await this.audit.logAction(orgId, userId, 'ALERT_RESOLVED', 'alert', id)
    }

    return updated
  }

  getAlertRules(orgId: string) {
    return this.prisma.alertRule.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    })
  }

  createAlertRule(orgId: string, data: { name: string; metric: string; condition: string; threshold: number; severity: any; channels: string[] }) {
    return this.prisma.alertRule.create({
      data: {
        ...data,
        organizationId: orgId,
      },
    })
  }

  async updateAlertRule(id: string, orgId: string, data: { name?: string; metric?: string; condition?: string; threshold?: number; severity?: any; enabled?: boolean; channels?: string[] }) {
    const rule = await this.prisma.alertRule.findFirst({
      where: { id, organizationId: orgId },
    })
    if (!rule) throw new NotFoundException('Alert rule not found')

    return this.prisma.alertRule.update({
      where: { id },
      data,
    })
  }

  async deleteAlertRule(id: string, orgId: string) {
    const rule = await this.prisma.alertRule.findFirst({
      where: { id, organizationId: orgId },
    })
    if (!rule) throw new NotFoundException('Alert rule not found')

    return this.prisma.alertRule.delete({
      where: { id },
    })
  }

  /**
   * Background task to evaluate CPU, RAM, and Disk space metrics against alert rules.
   */
  @Cron('*/15 * * * * *')
  async evaluateMetricAlertRules() {
    // 1. Get all active servers along with their latest metrics
    const servers = await this.prisma.server.findMany({
      include: {
        metrics: {
          orderBy: { timestamp: 'desc' },
          take: 1,
        }
      }
    })

    for (const server of servers) {
      const latestMetric = server.metrics[0]
      if (!latestMetric) continue

      // 2. Fetch enabled alert rules for this organization
      const rules = await this.prisma.alertRule.findMany({
        where: { organizationId: server.organizationId, enabled: true }
      })

      for (const rule of rules) {
        let metricValue = 0
        let metricName = ''

        // Map metric types
        if (rule.metric === 'cpu_utilization') {
          metricValue = latestMetric.cpu
          metricName = 'CPU Utilization'
        } else if (rule.metric === 'ram_utilization') {
          metricValue = (latestMetric.ram / latestMetric.ramTotal) * 100
          metricName = 'RAM Utilization'
        } else if (rule.metric === 'disk_space_percent') {
          metricValue = (latestMetric.disk / latestMetric.diskTotal) * 100
          metricName = 'Disk Space Utilization'
        } else {
          continue // Skip other metrics not supported directly in system checks
        }

        // Evaluate breach status
        let isBreached = false
        const cond = rule.condition
        const thresh = rule.threshold

        if (cond === 'GT' && metricValue > thresh) isBreached = true
        else if (cond === 'GTE' && metricValue >= thresh) isBreached = true
        else if (cond === 'LT' && metricValue < thresh) isBreached = true
        else if (cond === 'LTE' && metricValue <= thresh) isBreached = true
        else if (cond === 'EQ' && metricValue === thresh) isBreached = true

        const alertTitle = `Alert: ${rule.name}`

        if (isBreached) {
          // Check if already firing to avoid duplicate creation
          const existing = await this.prisma.alert.findFirst({
            where: {
              organizationId: server.organizationId,
              title: alertTitle,
              status: 'FIRING',
              resource: server.name,
            }
          })

          if (!existing) {
            const newAlert = await this.prisma.alert.create({
              data: {
                title: alertTitle,
                message: `${metricName} breached threshold on server ${server.name}. Current: ${metricValue.toFixed(1)}% (Threshold: ${thresh}%)`,
                severity: rule.severity,
                status: 'FIRING',
                source: 'AlertRules-Engine',
                resource: server.name,
                value: metricValue,
                threshold: thresh,
                organizationId: server.organizationId,
                createdAt: new Date(),
              }
            })

            console.log(`🚨 Metric Alert rule "${rule.name}" triggered FIRING for ${server.name}!`)
            
            // Dispatch notifications
            await this.notificationService.sendAlertNotification(
              server.organizationId,
              newAlert,
              rule.channels,
            )
          }
        } else {
          // Check if we have an active alert to auto-resolve
          const firingAlert = await this.prisma.alert.findFirst({
            where: {
              organizationId: server.organizationId,
              title: alertTitle,
              status: 'FIRING',
              resource: server.name,
            }
          })

          if (firingAlert) {
            const resolvedAlert = await this.prisma.alert.update({
              where: { id: firingAlert.id },
              data: {
                status: 'RESOLVED',
                resolvedAt: new Date(),
              }
            })

            console.log(`✓ Metric Alert rule "${rule.name}" returned to normal for ${server.name}. Auto-resolving.`)
            
            // Dispatch a resolution notice
            await this.notificationService.sendAlertNotification(
              server.organizationId,
              {
                ...resolvedAlert,
                message: `${metricName} returned to normal on server ${server.name} (Current: ${metricValue.toFixed(1)}%)`
              },
              rule.channels,
            )
          }
        }
      }
    }
  }
}

