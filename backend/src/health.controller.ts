import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common'
import { PrismaService } from './prisma/prisma.service'

@Controller('health')
export class HealthController {
  constructor(private prisma: PrismaService) {}

  @Get('liveness')
  @HttpCode(HttpStatus.OK)
  getLiveness() {
    return { status: 'UP', timestamp: new Date().toISOString() }
  }

  @Get('readiness')
  @HttpCode(HttpStatus.OK)
  async getReadiness() {
    try {
      // Validate database connectivity
      await this.prisma.$queryRaw`SELECT 1`
      return { status: 'UP', database: 'HEALTHY', timestamp: new Date().toISOString() }
    } catch (error) {
      return { status: 'DOWN', database: 'UNREACHABLE', error: error.message, timestamp: new Date().toISOString() }
    }
  }
}
