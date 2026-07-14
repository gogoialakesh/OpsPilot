import { Module } from '@nestjs/common'
import { SreService } from './sre.service'
import { SreController } from './sre.controller'
import { SreToolsRegistry } from './tools.registry'
import { InfrastructureModule } from '../infrastructure/infrastructure.module'
import { AlertsModule } from '../alerts/alerts.module'
import { GitModule } from '../git/git.module'

@Module({
  imports: [InfrastructureModule, AlertsModule, GitModule],
  controllers: [SreController],
  providers: [SreService, SreToolsRegistry],
  exports: [SreService, SreToolsRegistry],
})
export class SreModule {}
