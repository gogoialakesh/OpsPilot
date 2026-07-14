import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class AuditService {
  constructor(private prisma: PrismaService) {}

  getLogs(orgId: string) {
    return this.prisma.auditLog.findMany({
      where: { organizationId: orgId },
      orderBy: { timestamp: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            avatar: true,
          },
        },
      },
      take: 100,
    })
  }

  async logAction(
    orgId: string,
    userId: string,
    action: string,
    resource: string,
    resourceId?: string,
    ipAddress?: string,
  ) {
    return this.prisma.auditLog.create({
      data: {
        action,
        resource,
        resourceId,
        userId,
        organizationId: orgId,
        ipAddress,
      },
    })
  }

  async createCustomLog(
    orgId: string,
    userId: string,
    action: string,
    resource: string,
    resourceId?: string,
    metadata?: any,
    ipAddress?: string,
  ) {
    return this.prisma.auditLog.create({
      data: {
        action,
        resource,
        resourceId,
        userId,
        organizationId: orgId,
        ipAddress,
        metadata: metadata || null,
      },
    })
  }
}
