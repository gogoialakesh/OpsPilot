import { Controller, Post, Body, UseGuards, BadRequestException } from '@nestjs/common'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { OrgId } from '../common/decorators/org.decorator'
import { RazorpayService } from './razorpay.service'
import { PrismaService } from '../prisma/prisma.service'

@Controller('billing')
@UseGuards(JwtAuthGuard)
export class BillingController {
  constructor(
    private razorpayService: RazorpayService,
    private prisma: PrismaService,
  ) {}

  @Post('create-order')
  async createOrder(
    @Body() body: { amount: number; planId: string },
    @OrgId() orgId: string,
  ) {
    if (!body.amount || !body.planId) {
      throw new BadRequestException('Amount and planId are required')
    }

    const receipt = `rcpt_${orgId.slice(-8)}_${Date.now()}`
    return this.razorpayService.createOrder(body.amount, 'INR', receipt)

  }

  @Post('verify-payment')
  async verifyPayment(
    @Body() body: { orderId: string; paymentId: string; signature: string; planId: string },
    @OrgId() orgId: string,
  ) {
    const { orderId, paymentId, signature, planId } = body

    const isVerified = this.razorpayService.verifyPaymentSignature(orderId, paymentId, signature)
    if (!isVerified) {
      throw new BadRequestException('Invalid payment signature')
    }

    // On payment verification success, update organization's subscription plan
    // Standard plans: FREE, PRO, ENTERPRISE
    const plan = planId.toUpperCase() as 'FREE' | 'PRO' | 'ENTERPRISE'
    if (plan !== 'FREE' && plan !== 'PRO' && plan !== 'ENTERPRISE') {
      throw new BadRequestException('Invalid plan ID')
    }

    await this.prisma.organization.update({
      where: { id: orgId },
      data: { plan },
    })

    return { success: true, message: `Successfully subscribed to ${planId}` }
  }
}
