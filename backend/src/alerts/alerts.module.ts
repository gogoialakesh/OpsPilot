import { Module } from '@nestjs/common'
import { AlertsController } from './alerts.controller'
import { AlertsService } from './alerts.service'
import { NotificationService } from './notification.service'

@Module({
  controllers: [AlertsController],
  providers: [AlertsService, NotificationService],
  exports: [AlertsService, NotificationService],
})
export class AlertsModule {}
