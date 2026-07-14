import { Controller, Get, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { IntegrationsService } from './integrations.service'

@Controller('integrations')
@UseGuards(JwtAuthGuard)
export class IntegrationsController {
  constructor(private service: IntegrationsService) {}

  @Get()
  getIntegrations() {
    return this.service.getIntegrations()
  }
}
