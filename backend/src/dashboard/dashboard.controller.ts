import { Controller, Get, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { OrgId } from '../common/decorators/org.decorator'
import { DashboardService } from './dashboard.service'

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private service: DashboardService) {}

  @Get('stats')
  stats(@OrgId() orgId: string) {
    return this.service.getStats(orgId)
  }

  @Get('activity')
  activity(@OrgId() orgId: string) {
    return this.service.getRecentActivity(orgId)
  }
}