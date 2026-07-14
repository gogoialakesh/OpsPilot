import { Injectable, BadRequestException, InternalServerErrorException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as crypto from 'crypto'
// Import Razorpay using require due to standard module exports of older SDKs
const Razorpay = require('razorpay')

@Injectable()
export class RazorpayService {
  private razorpay: any

  constructor(private configService: ConfigService) {
    const keyId = this.configService.get<string>('RAZORPAY_KEY_ID')
    const keySecret = this.configService.get<string>('RAZORPAY_KEY_SECRET')

    if (!keyId || !keySecret) {
      throw new InternalServerErrorException('Razorpay credentials are not configured')
    }

    this.razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    })
  }

  async createOrder(amount: number, currency = 'INR', receipt: string) {
    if (amount < 100) {
      throw new BadRequestException('Amount must be at least 100 paise')
    }

    try {
      const order = await this.razorpay.orders.create({
        amount,
        currency,
        receipt,
      })
      return {
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
      }
    } catch (err: any) {
      console.error('Razorpay SDK Order Error:', err)
      throw new InternalServerErrorException(err.message || 'Razorpay order creation failed')
    }

  }

  verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
    if (!orderId || !paymentId || !signature) {
      throw new BadRequestException('Missing fields for signature verification')
    }

    const keySecret = this.configService.get<string>('RAZORPAY_KEY_SECRET')
    if (!keySecret) {
      throw new InternalServerErrorException('Razorpay credentials are not configured')
    }

    const generatedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(orderId + '|' + paymentId)
      .digest('hex')

    return generatedSignature === signature
  }
}
