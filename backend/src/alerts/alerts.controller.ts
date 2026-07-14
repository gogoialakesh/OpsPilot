import { Controller, Get, Post, Patch, Delete, Param, Body, Request, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { OrgId } from '../common/decorators/org.decorator'
import { AlertsService } from './alerts.service'

@Controller('alerts')
@UseGuards(JwtAuthGuard)
export class AlertsController {
  constructor(private service: AlertsService) {}

  @Get()
  getAlerts(@OrgId() orgId: string) {
    return this.service.getAlerts(orgId)
  }

  @Post(':id/resolve')
  resolveAlert(
    @Param('id') id: string,
    @OrgId() orgId: string,
    @Request() req: any,
  ) {
    const userId = req.user?.userId
    return this.service.resolveAlert(id, orgId, userId)
  }

  @Get('rules')
  getAlertRules(@OrgId() orgId: string) {
    return this.service.getAlertRules(orgId)
  }

  @Post('rules')
  createAlertRule(
    @OrgId() orgId: string,
    @Body() data: { name: string; metric: string; condition: string; threshold: number; severity: any; channels: string[] },
  ) {
    return this.service.createAlertRule(orgId, data)
  }

  @Patch('rules/:id')
  updateAlertRule(
    @Param('id') id: string,
    @OrgId() orgId: string,
    @Body() data: { name?: string; metric?: string; condition?: string; threshold?: number; severity?: any; enabled?: boolean; channels?: string[] },
  ) {
    return this.service.updateAlertRule(id, orgId, data)
  }

  @Delete('rules/:id')
  deleteAlertRule(@Param('id') id: string, @OrgId() orgId: string) {
    return this.service.deleteAlertRule(id, orgId)
  }
}

