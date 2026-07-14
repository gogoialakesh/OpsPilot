import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaService } from '../prisma/prisma.service'
import axios from 'axios'
import * as nodemailer from 'nodemailer'

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name)

  constructor(
    private config: ConfigService,
    private prisma: PrismaService,
  ) {}

  /**
   * Dispatch alert notifications via multiple channels
   */
  async sendAlertNotification(
    orgId: string,
    alert: { id: string; title: string; message: string; severity: string; status: string; resource?: string | null },
    channels: string[],
  ) {
    this.logger.log(`Dispatching notifications for alert "${alert.title}" via: ${channels.join(', ')}`)

    for (const channel of channels) {
      try {
        if (channel.toLowerCase() === 'slack') {
          await this.sendSlackNotification(orgId, alert)
        } else if (channel.toLowerCase() === 'email') {
          await this.sendEmailNotification(orgId, alert)
        }
      } catch (err: any) {
        this.logger.error(`Failed to dispatch alert notification on channel ${channel}: ${err.message}`)
      }
    }
  }

  /**
   * Sends a structured message block to a Slack Webhook
   */
  private async sendSlackNotification(orgId: string, alert: any) {
    // Check if a custom Slack integration is set up in the database for the organization
    const integration = await this.prisma.integration.findUnique({
      where: { organizationId_slug: { organizationId: orgId, slug: 'slack' } },
    })

    let webhookUrl = this.config.get<string>('SLACK_WEBHOOK_URL')

    if (integration && integration.status === 'CONNECTED' && integration.configEncrypted) {
      try {
        // Safe configuration extraction (if encrypted config exists, else fallback)
        const config = JSON.parse(integration.configEncrypted)
        if (config.webhookUrl) {
          webhookUrl = config.webhookUrl
        }
      } catch {
        // Fallback to default
      }
    }

    const payload = {
      text: `🚨 *Alert Firing: ${alert.title}*`,
      attachments: [
        {
          color: alert.severity === 'CRITICAL' ? '#EF4444' : '#FACC15',
          blocks: [
            {
              type: 'section',
              text: {
                type: 'mrkdwn',
                text: `*Status:* \`${alert.status}\` | *Severity:* \`${alert.severity}\`\n*Message:* ${alert.message}\n*Resource:* \`${alert.resource || 'N/A'}\``,
              },
            },
            {
              type: 'context',
              elements: [
                {
                  type: 'mrkdwn',
                  text: `OpsPilot Alerting Engine | ID: \`${alert.id}\``,
                },
              ],
            },
          ],
        },
      ],
    }

    if (webhookUrl && webhookUrl.startsWith('http')) {
      await axios.post(webhookUrl, payload)
      this.logger.log(`Slack webhook notification sent successfully for alert: ${alert.id}`)
    } else {
      this.logger.warn(`No Slack Webhook URL configured. Simulated Slack Block payload:`)
      console.log(JSON.stringify(payload, null, 2))
    }
  }

  /**
   * Sends a structured alert email using Nodemailer
   */
  private async sendEmailNotification(orgId: string, alert: any) {
    const smtpHost = this.config.get<string>('SMTP_HOST')
    const smtpPort = this.config.get<number>('SMTP_PORT') || 587
    const smtpUser = this.config.get<string>('SMTP_USER')
    const smtpPass = this.config.get<string>('SMTP_PASS')
    const emailFrom = this.config.get<string>('EMAIL_FROM') || 'alerts@opspilot.ai'

    // Fetch members of this organization to get target email addresses
    const members = await this.prisma.organizationMember.findMany({
      where: { organizationId: orgId },
      include: { user: true },
    })

    const emails = members.map(m => m.user.email).filter(Boolean)
    if (emails.length === 0) {
      emails.push('admin@acme.com') // Fallback
    }

    const htmlBody = `
      <div style="font-family: sans-serif; background-color: #09090b; color: #f4f4f5; padding: 24px; border-radius: 8px; border: 1px solid #27272a; max-width: 600px;">
        <h2 style="color: ${alert.severity === 'CRITICAL' ? '#ef4444' : '#facc15'}; margin-top: 0; font-size: 20px;">
          🚨 ${alert.status}: ${alert.title}
        </h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-top: 16px;">
          <tr style="border-bottom: 1px solid #27272a;">
            <td style="padding: 8px 0; color: #a1a1aa; font-weight: bold; width: 120px;">Severity</td>
            <td style="padding: 8px 0; color: #e4e4e7;">${alert.severity}</td>
          </tr>
          <tr style="border-bottom: 1px solid #27272a;">
            <td style="padding: 8px 0; color: #a1a1aa; font-weight: bold;">Resource</td>
            <td style="padding: 8px 0; color: #e4e4e7; font-family: monospace;">${alert.resource || 'N/A'}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #a1a1aa; font-weight: bold; vertical-align: top;">Message</td>
            <td style="padding: 8px 0; color: #e4e4e7; line-height: 1.5;">${alert.message}</td>
          </tr>
        </table>
        <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #27272a; font-size: 12px; color: #71717a;">
          OpsPilot DevOps Incident Platform.
        </div>
      </div>
    `

    if (smtpHost && smtpUser && smtpPass && smtpHost !== 'smtp.resend.com') {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      })

      await transporter.sendMail({
        from: `"${this.config.get<string>('NEXT_PUBLIC_APP_NAME') || 'OpsPilot AI'}" <${emailFrom}>`,
        to: emails.join(', '),
        subject: `[${alert.severity}] OpsPilot Alert: ${alert.title}`,
        html: htmlBody,
      })

      this.logger.log(`SMTP Alert email sent successfully to: ${emails.join(', ')}`)
    } else {
      this.logger.warn(`SMTP credentials not fully configured or set to default mock. Simulated Email Dispatch:`)
      this.logger.log(`To: ${emails.join(', ')}`)
      this.logger.log(`Subject: [${alert.severity}] OpsPilot Alert: ${alert.title}`)
      console.log(htmlBody)
    }
  }
}
