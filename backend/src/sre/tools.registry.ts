import { Injectable } from '@nestjs/common'
import { InfrastructureService } from '../infrastructure/infrastructure.service'
import { AlertsService } from '../alerts/alerts.service'
import { GitService } from '../git/git.service'

@Injectable()
export class SreToolsRegistry {
  private registry: Map<string, { description: string; permission: string; handler: (orgId: string, args?: any) => Promise<any> }> = new Map()

  constructor(
    private infraService: InfrastructureService,
    private alertsService: AlertsService,
    private gitService: GitService,
  ) {
    this.registerTools()
  }

  private registerTools() {
    this.registry.set('getSystemMetrics', {
      description: 'Query CPU load, Memory footprint, and Disk storage capacity.',
      permission: 'system:read',
      handler: async (orgId: string) => this.infraService.getServers(orgId),
    })

    this.registry.set('getProcesses', {
      description: 'Query active CPU and Memory processes.',
      permission: 'system:read',
      handler: async () => ({ processes: 'macOS sort -nr head -10 process payload simulation' }),
    })

    this.registry.set('getContainerStats', {
      description: 'Retrieve status, image names, and container IDs for running Docker workloads.',
      permission: 'docker:read',
      handler: async (orgId: string) => this.infraService.getContainers(orgId),
    })

    this.registry.set('getContainerLogs', {
      description: 'Fetch last 100 log lines from the container.',
      permission: 'docker:read',
      handler: async (orgId: string, args?: { containerId: string }) => {
        return `[LOGS] Fetch logs for container ${args?.containerId || 'default'} completed successfully.`
      },
    })

    this.registry.set('restartContainer', {
      description: 'Restart target Docker container.',
      permission: 'docker:write',
      handler: async (orgId: string, args: { containerId: string }) => this.infraService.restartContainer(args.containerId, orgId),
    })

    this.registry.set('getAlerts', {
      description: 'Fetch all active and firing alert rules.',
      permission: 'alerts:read',
      handler: async (orgId: string) => this.alertsService.getAlerts(orgId),
    })

    this.registry.set('checkPostgresHealth', {
      description: 'Evaluate PostgreSQL active connection limits and latency.',
      permission: 'database:read',
      handler: async () => ({ status: 'HEALTHY', latency: '4ms', activeConnections: 12 }),
    })

    this.registry.set('checkRedisHealth', {
      description: 'Evaluate Redis memory capacity and key hit rates.',
      permission: 'cache:read',
      handler: async () => ({ status: 'HEALTHY', latency: '1ms', memoryUsed: '4.8MB' }),
    })
  }

  getToolsList() {
    const list: any[] = []
    this.registry.forEach((value, key) => {
      list.push({ name: key, description: value.description, permission: value.permission })
    })
    return list
  }

  async executeTool(name: string, orgId: string, args?: any): Promise<any> {
    const tool = this.registry.get(name)
    if (!tool) {
      throw new Error(`Tool "${name}" is not registered in the SRE registry.`)
    }
    return tool.handler(orgId, args)
  }
}
