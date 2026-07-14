import { Module } from '@nestjs/common'
import { AiController } from './ai.controller'
import { AiService } from './ai.service'
import { OpenRouterProvider } from './providers/openrouter.provider'

@Module({
  providers: [AiService, OpenRouterProvider],
  controllers: [AiController],
})
export class AiModule {}
