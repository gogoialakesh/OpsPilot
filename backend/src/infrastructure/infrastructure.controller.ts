import { Controller, Get, Post, Param, Body, Res, Request, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { OrgId } from '../common/decorators/org.decorator'
import { InfrastructureService } from './infrastructure.service'

@Controller('infrastructure')
export class InfrastructureController {
  constructor(private service: InfrastructureService) {}

  @Get('servers')
  @UseGuards(JwtAuthGuard)
  getServers(@OrgId() orgId: string) {
    return this.service.getServers(orgId)
  }

  @Get('containers')
  @UseGuards(JwtAuthGuard)
  getContainers(@OrgId() orgId: string) {
    return this.service.getContainers(orgId)
  }

  @Post('containers/:id/restart')
  @UseGuards(JwtAuthGuard)
  restartContainer(
    @Param('id') id: string,
    @OrgId() orgId: string,
    @Request() req: any,
  ) {
    const userId = req.user?.userId
    return this.service.restartContainer(id, orgId, userId)
  }

  @Post('servers')
  @UseGuards(JwtAuthGuard)
  addServer(
    @OrgId() orgId: string,
    @Body() body: { name: string; host: string; port?: number; region?: string; tags?: string[] },
  ) {
    return this.service.createServer(orgId, body)
  }

  @Get('install-agent.sh')
  getInstallScript(@Res() res: any) {
    const script = this.service.getInstallScript()
    res.setHeader('Content-Type', 'text/plain')
    return res.send(script)
  }

  @Post('servers/agent-register')
  agentRegister(
    @Body() body: { name: string; host: string; orgId: string; os?: string; region?: string; tags?: string[] },
  ) {
    return this.service.registerAgent(body)
  }
}
