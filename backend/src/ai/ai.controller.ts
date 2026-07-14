import { Controller, Post, Body, Param, Get, UseGuards } from '@nestjs/common'
import { AiService } from './ai.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { OrgId, UserId } from '../common/decorators/org.decorator'

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private service: AiService) {}

  @Post('conversations/:id/messages')
  chat(
    @Param('id') conversationId: string,
    @Body() body: { message: string },
    @OrgId() orgId: string,
    @UserId() userId: string,
  ) {
    return this.service.chat(orgId, conversationId, body.message, userId)
  }
}
