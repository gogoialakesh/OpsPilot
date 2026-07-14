import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { BillingController } from './billing.controller'
import { RazorpayService } from './razorpay.service'
import { PrismaModule } from '../prisma/prisma.module'

@Module({
  imports: [ConfigModule, PrismaModule],
  controllers: [BillingController],
  providers: [RazorpayService],
  exports: [RazorpayService],
})
export class BillingModule {}
