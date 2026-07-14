import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler'
import { APP_GUARD } from '@nestjs/core'
import { ScheduleModule } from '@nestjs/schedule'
import { PrismaModule } from './prisma/prisma.module'
import { AuthModule } from './auth/auth.module'
import { UsersModule } from './users/users.module'
import { DashboardModule } from './dashboard/dashboard.module'
import { AiModule } from './ai/ai.module'
import { InfrastructureModule } from './infrastructure/infrastructure.module'
import { IncidentsModule } from './incidents/incidents.module'
import { AlertsModule } from './alerts/alerts.module'
import { LogsModule } from './logs/logs.module'
import { MonitoringModule } from './monitoring/monitoring.module'
import { IntegrationsModule } from './integrations/integrations.module'
import { GitModule } from './git/git.module'
import { BillingModule } from './billing/billing.module'
import { AuditModule } from './audit/audit.module'
import { SreModule } from './sre/sre.module'
import { HealthController } from './health.controller'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    ScheduleModule.forRoot(),
    PrismaModule,
    AuthModule,
    UsersModule,
    DashboardModule,
    AiModule,
    InfrastructureModule,
    IncidentsModule,
    AlertsModule,
    LogsModule,
    MonitoringModule,
    IntegrationsModule,
    GitModule,
    BillingModule,
    AuditModule,
    SreModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}

