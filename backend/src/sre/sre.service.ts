import { Injectable } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'

@Injectable()
export class SreService {
  constructor(private prisma: PrismaService) {}

  // Predefined runbooks / SOPs
  getRunbook(service: string) {
    const runbooks: Record<string, string[]> = {
      'opspilot-api': [
        'Check recent git deployments for connection anomalies.',
        'Inspect top CPU-consuming server processes.',
        'Review the last 200 error logs in Log Center.',
        'Restart the Docker container if memory limit is breached.',
        'Verify database pool connectivity.',
      ],
      'postgres-main': [
        'Validate active Postgres connections in database pool.',
        'Verify host storage disk usage capacity.',
        'Clear old log volumes to reclaim disk blocks.',
        'Verify container restart logs in Docker.',
      ],
      'redis-cache': [
        'Inspect memory utilization constraints.',
        'Verify network connection status between backend and cache.',
        'Clear Redis cache keys if buffer overhead spikes.',
      ]
    }
    return runbooks[service.toLowerCase()] || [
      'Inspect service configuration variables.',
      'Check Docker container resource usage.',
      'Review error logs and warning alerts.',
    ]
  }

  getKnowledgeEntries(orgId: string) {
    return this.prisma.sreKnowledgeBase.findMany({
      where: { organizationId: orgId },
      orderBy: { createdAt: 'desc' },
    })
  }

  createKnowledgeEntry(
    orgId: string,
    data: { incidentTitle: string; rootCause: string; resolution: string; timeToRecover: string; lessonsLearned: string },
  ) {
    return this.prisma.sreKnowledgeBase.create({
      data: {
        incidentTitle: data.incidentTitle,
        rootCause: data.rootCause,
        resolution: data.resolution,
        timeToRecover: data.timeToRecover,
        lessonsLearned: data.lessonsLearned,
        organizationId: orgId,
      }
    })
  }
}
