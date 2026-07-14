import { Controller, Get, Post, Patch, Body, Param, Res, Request, UseGuards } from '@nestjs/common'
import type { Response } from 'express'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { OrgId } from '../common/decorators/org.decorator'
import { IncidentsService } from './incidents.service'
import { IncidentSeverity } from '@prisma/client'


@Controller('incidents')
@UseGuards(JwtAuthGuard)
export class IncidentsController {
  constructor(private service: IncidentsService) {}

  @Get()
  getIncidents(@OrgId() orgId: string) {
    return this.service.getIncidents(orgId)
  }

  @Post()
  createIncident(
    @OrgId() orgId: string,
    @Body() body: { title: string; description: string; severity: IncidentSeverity; affectedServices: string[] },
    @Request() req: any,
  ) {
    const userId = req.user?.userId
    return this.service.createIncident(orgId, body, userId)
  }

  @Post(':id/resolve')
  resolveIncident(
    @Param('id') id: string,
    @OrgId() orgId: string,
    @Request() req: any,
  ) {
    const userId = req.user?.userId
    return this.service.resolveIncident(id, orgId, userId)
  }

  @Post(':id/rca')
  async generateRca(@Param('id') id: string, @OrgId() orgId: string, @Res() res: any) {

    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')
    res.flushHeaders()

    try {
      const upstreamStream = await this.service.generateRcaStream(id, orgId)
      const reader = (upstreamStream as any).getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed || trimmed === 'data: [DONE]') continue
          if (!trimmed.startsWith('data: ')) continue

          try {
            const json = JSON.parse(trimmed.slice(6))
            const delta = json.choices?.[0]?.delta?.content
            if (delta) {
              res.write(`data: ${JSON.stringify({ delta })}\n\n`)
            }
          } catch { /* skip malformed */ }
        }
      }

      res.write('data: [DONE]\n\n')
    } catch (err: any) {
      res.write(`data: ${JSON.stringify({ error: err.message || 'RCA generation failed' })}\n\n`)
    } finally {
      res.end()
    }
  }

  @Patch(':id/rca')
  saveRca(
    @Param('id') id: string,
    @OrgId() orgId: string,
    @Body() body: { rootCause: string; recommendedFix: string; rcaReport?: string },
  ) {
    return this.service.saveRca(id, orgId, body.rootCause, body.recommendedFix, body.rcaReport)
  }

  @Post(':id/apply-fix')
  applyFix(
    @Param('id') id: string,
    @OrgId() orgId: string,
    @Request() req: any,
  ) {
    const userId = req.user?.userId
    return this.service.applyFix(id, orgId, userId)
  }
}


