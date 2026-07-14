import { Controller, Get, Post, Body, Request, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { OrgId } from '../common/decorators/org.decorator'
import { AuditService } from './audit.service'

@Controller('audit')
@UseGuards(JwtAuthGuard)
export class AuditController {
  constructor(private service: AuditService) {}

  @Get()
  getLogs(@OrgId() orgId: string) {
    return this.service.getLogs(orgId)
  }

  @Post('log')
  createLog(
    @OrgId() orgId: string,
    @Request() req: any,
    @Body() body: { action: string; resource: string; resourceId?: string; metadata?: any },
  ) {
    const userId = req.user?.userId
    return this.service.createCustomLog(orgId, userId, body.action, body.resource, body.resourceId, body.metadata)
  }
}
