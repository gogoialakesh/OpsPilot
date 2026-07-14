import { Controller, Get, Post, Query, Body, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { OrgId } from '../common/decorators/org.decorator'
import { SreService } from './sre.service'
import { SreToolsRegistry } from './tools.registry'

@Controller('sre')
@UseGuards(JwtAuthGuard)
export class SreController {
  constructor(
    private service: SreService,
    private toolsRegistry: SreToolsRegistry,
  ) {}

  @Get('runbook')
  getRunbook(@Query('service') serviceName: string) {
    return this.service.getRunbook(serviceName || 'default')
  }

  @Get('knowledge')
  getKnowledgeEntries(@OrgId() orgId: string) {
    return this.service.getKnowledgeEntries(orgId)
  }

  @Post('knowledge')
  createKnowledgeEntry(
    @OrgId() orgId: string,
    @Body() body: { incidentTitle: string; rootCause: string; resolution: string; timeToRecover: string; lessonsLearned: string },
  ) {
    return this.service.createKnowledgeEntry(orgId, body)
  }

  @Get('tools')
  getTools() {
    return this.toolsRegistry.getToolsList()
  }

  @Post('tools/execute')
  executeTool(
    @OrgId() orgId: string,
    @Body() body: { name: string; args?: any },
  ) {
    return this.toolsRegistry.executeTool(body.name, orgId, body.args)
  }
}
