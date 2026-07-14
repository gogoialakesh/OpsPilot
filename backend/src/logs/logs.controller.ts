import { Controller, Get, Post, Query, Res, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { OrgId } from '../common/decorators/org.decorator'
import { LogsService } from './logs.service'
import { LogLevel } from '@prisma/client'

@Controller('logs')
@UseGuards(JwtAuthGuard)
export class LogsController {
  constructor(private service: LogsService) {}

  @Get()
  getLogs(
    @OrgId() orgId: string,
    @Query('level') level?: LogLevel,
    @Query('search') search?: string,
    @Query('host') host?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
  ) {
    return this.service.getLogs(orgId, level, search, host, from, to)
  }

  @Get('hosts')
  getHosts(@OrgId() orgId: string) {
    return this.service.getHosts(orgId)
  }

  @Get('export')
  async exportLogs(
    @OrgId() orgId: string,
    @Query('format') format: 'csv' | 'log' = 'csv',
    @Query('level') level?: LogLevel,
    @Query('search') search?: string,
    @Query('host') host?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Res() res?: any,
  ) {
    const content = await this.service.exportLogs(orgId, format, level, search, host, from, to)
    const filename = `opspilot-logs-${new Date().toISOString().slice(0, 10)}.${format === 'csv' ? 'csv' : 'log'}`
    const mimeType = format === 'csv' ? 'text/csv' : 'text/plain'
    res.setHeader('Content-Type', mimeType)
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    return res.send(content)
  }

  @Post('scan')
  scanAnomalies(@OrgId() orgId: string) {
    return this.service.scanAnomalies(orgId)
  }

  @Post('test-error')
  createTestError(@OrgId() orgId: string) {
    return this.service.createTestError(orgId)
  }
}
