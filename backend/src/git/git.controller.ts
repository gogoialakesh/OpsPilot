import { Controller, Get, Post, Body, Param, Request, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { OrgId } from '../common/decorators/org.decorator'
import { GitService } from './git.service'

@Controller('git')
@UseGuards(JwtAuthGuard)
export class GitController {
  constructor(private service: GitService) {}

  @Get('integration')
  getIntegration(@OrgId() orgId: string) {
    return this.service.getGitIntegration(orgId)
  }

  @Get('repositories')
  getRepositories(@OrgId() orgId: string) {
    return this.service.getRepositories(orgId)
  }

  @Post('connect')
  connectGit(@OrgId() orgId: string, @Body('username') username: string) {
    return this.service.connectGit(orgId, username)
  }

  @Post('repositories/:repoId/deploy')
  triggerDeployment(
    @Param('repoId') repoId: string,
    @OrgId() orgId: string,
    @Body('branch') branch: string,
    @Request() req: any
  ) {
    const userId = req.user?.userId
    return this.service.triggerDeployment(repoId, branch || 'main', userId, orgId)
  }
}
