import { Injectable, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../prisma/prisma.service'
import { IncidentSeverity } from '@prisma/client'
import { AuditService } from '../audit/audit.service'

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

@Injectable()
export class IncidentsService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
  ) {}

  getIncidents(orgId: string) {
    return this.prisma.incident.findMany({
      where: { organizationId: orgId },
      include: { timeline: { orderBy: { timestamp: 'asc' } } },
      orderBy: { createdAt: 'desc' },
    })
  }

  async createIncident(
    orgId: string,
    data: { title: string; description: string; severity: IncidentSeverity; affectedServices: string[] },
    userId?: string,
  ) {
    const created = await this.prisma.incident.create({
      data: {
        title: data.title,
        description: data.description,
        severity: data.severity,
        affectedServices: data.affectedServices || [],
        organizationId: orgId,
        status: 'OPEN',
        timeline: {
          create: {
            type: 'TRIGGERED',
            message: `Incident created: ${data.description}`,
            timestamp: new Date(),
          },
        },
      },
      include: { timeline: { orderBy: { timestamp: 'asc' } } },
    })

    if (userId) {
      await this.audit.logAction(orgId, userId, 'INCIDENT_CREATED', 'incident', created.id)
    }

    return created
  }

  async resolveIncident(id: string, orgId: string, userId?: string) {
    const incident = await this.prisma.incident.findFirst({ where: { id, organizationId: orgId } })
    if (!incident) throw new NotFoundException('Incident not found')

    const updated = await this.prisma.incident.update({
      where: { id },
      data: {
        status: 'RESOLVED',
        resolvedAt: new Date(),
        timeline: {
          create: {
            type: 'RESOLVED',
            message: 'Incident resolved by user action',
            timestamp: new Date(),
          }
        }
      },
      include: { timeline: { orderBy: { timestamp: 'asc' } } }
    })

    if (userId) {
      await this.audit.logAction(orgId, userId, 'INCIDENT_RESOLVED', 'incident', id)
    }

    return updated
  }

  async generateRcaStream(id: string, orgId: string): Promise<ReadableStream> {
    const incident = await this.prisma.incident.findFirst({
      where: { id, organizationId: orgId },
      include: { timeline: { orderBy: { timestamp: 'asc' } } },
    })
    if (!incident) throw new NotFoundException('Incident not found')

    const apiKey = process.env.OPENROUTER_API_KEY
    const model = process.env.OPENROUTER_DEFAULT_MODEL || 'anthropic/claude-3.5-sonnet'

    const systemPrompt = `You are OpsPilot AI, an expert Site Reliability Engineer and DevOps specialist. 
Your task is to perform a thorough Root Cause Analysis (RCA) for a production incident.

Provide a well-structured RCA report in Markdown with the following sections:
1. **Executive Summary** — 2-3 sentence overview
2. **Timeline of Events** — based on the incident timeline provided
3. **Root Cause Analysis** — the primary and contributing causes
4. **Impact Assessment** — affected services, users, and duration
5. **Remediation Steps** — immediate actions taken and recommended
6. **Prevention Checklist** — 5-7 concrete steps to prevent recurrence
7. **Action Items** — prioritized table of owner/action/deadline

Be specific, technical, and actionable. Use code blocks for commands.`

    const userMessage = `Please generate a Root Cause Analysis for this incident:

**Title:** ${incident.title}
**Severity:** ${incident.severity}
**Status:** ${incident.status}
**Description:** ${incident.description}
**Affected Services:** ${incident.affectedServices.join(', ') || 'N/A'}
**Root Cause (preliminary):** ${incident.rootCause || 'Not yet identified'}
**Recommended Fix (preliminary):** ${incident.recommendedFix || 'Not yet identified'}

**Timeline:**
${incident.timeline.map(e => `- [${new Date(e.timestamp).toISOString()}] ${e.type}: ${e.message}`).join('\n') || '- No timeline events recorded'}

Generate a comprehensive, production-ready RCA report.`

    const response = await fetch(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:3000',
        'X-Title': 'OpsPilot RCA Engine',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage },
        ],
        temperature: 0.2,
        max_tokens: 4096,
        stream: true,
      }),
    })

    if (!response.ok) {
      throw new Error(`OpenRouter error: ${response.status}`)
    }

    return response.body as ReadableStream
  }

  async saveRca(id: string, orgId: string, rootCause: string, recommendedFix: string, rcaReport?: string) {
    const incident = await this.prisma.incident.findFirst({ where: { id, organizationId: orgId } })
    if (!incident) throw new NotFoundException('Incident not found')

    return this.prisma.incident.update({
      where: { id },
      data: {
        rootCause,
        recommendedFix,
        rcaReport,
        status: incident.status === 'OPEN' ? 'IDENTIFIED' : incident.status,
        timeline: {
          create: {
            type: 'AI_ANALYSIS',
            message: 'AI-generated Root Cause Analysis saved to incident',
            timestamp: new Date(),
          }
        }
      },
      include: { timeline: { orderBy: { timestamp: 'asc' } } }
    })
  }

  async applyFix(id: string, orgId: string, userId?: string) {
    const incident = await this.prisma.incident.findFirst({ where: { id, organizationId: orgId } })
    if (!incident) throw new NotFoundException('Incident not found')

    const updated = await this.prisma.incident.update({
      where: { id },
      data: {
        status: 'RESOLVED',
        resolvedAt: new Date(),
        timeline: {
          create: {
            type: 'RESOLVED',
            message: `AI Assistance applied recommended fix: ${incident.recommendedFix || 'Resolved issue'}`,
            timestamp: new Date(),
          }
        }
      },
      include: { timeline: { orderBy: { timestamp: 'asc' } } }
    })

    if (userId) {
      await this.audit.logAction(orgId, userId, 'INCIDENT_RESOLVED', 'incident', id)
    }

    return updated
  }
}


