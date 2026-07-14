import { Controller, Get, Patch, Body, Request, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { UsersService } from './users.service'

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private service: UsersService) {}

  @Get('me')
  async getMe(@Request() req: any) {
    const user = await this.service.findById(req.user.userId)
    return {
      id: user?.id,
      email: user?.email,
      name: user?.name,
      avatar: user?.avatar,
    }
  }

  @Patch('me')
  async updateMe(
    @Request() req: any,
    @Body() data: { name?: string; email?: string },
  ) {
    return this.service.updateUser(req.user.userId, data)
  }
}
