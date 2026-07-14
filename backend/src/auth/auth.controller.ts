import { Controller, Post, Body, Get, UseGuards, Request, HttpCode } from '@nestjs/common'
import { AuthService } from './auth.service'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { OrgId, UserId } from '../common/decorators/org.decorator'

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('register')
  register(@Body() body: { email: string; name: string; password: string; orgName: string }) {
    return this.auth.register(body.email, body.name, body.password, body.orgName)
  }

  @Post('login')
  login(@Body() body: { email: string; password: string }) {
    return this.auth.login(body.email, body.password)
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Request() req: any) {
    return req.user
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  logout(@UserId() userId: string, @OrgId() orgId: string, @Request() req: any) {
    return this.auth.logout(userId, orgId, req.ip)
  }
}
