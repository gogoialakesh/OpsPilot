import { Injectable } from '@nestjs/common'
import { OpenRouterProvider } from './providers/openrouter.provider'
import { PrismaService } from '../prisma/prisma.service'

const SYSTEM_PROMPT = `You are OpsPilot AI, an expert DevOps assistant embedded in a production monitoring platform.
You have access to real-time infrastructure data. Always base your answers on the actual metrics and logs provided.
Never make up data. If you need metrics, use the provided tools.
Be concise, technical, and actionable. Format responses in markdown.`

@Injectable()
export class AiService {
  constructor(private provider: OpenRouterProvider, private prisma: PrismaService) {}

  async chat(orgId: string, conversationId: string, userMessage: string, userId?: string) {
    const settings = await this.prisma.aiSettings.findUnique({ where: { organizationId: orgId } })
    const model = settings?.model || 'anthropic/claude-3.5-sonnet'

    const prevMessages = await this.prisma.aiMessage.findMany({
      where: { conversationId },
      orderBy: { timestamp: 'asc' },
      take: 20,
    })

    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...prevMessages.map(m => ({ role: m.role, content: m.content })),
      { role: 'user', content: userMessage },
    ]

    const result = await this.provider.chat(messages, model, {
      temperature: settings?.temperature ?? 0.3,
      maxTokens: settings?.maxTokens ?? 4096,
    })

    await this.prisma.aiMessage.createMany({
      data: [
        { conversationId, role: 'user', content: userMessage, userId },
        { conversationId, role: 'assistant', content: result.content, inputTokens: result.inputTokens, outputTokens: result.outputTokens },
      ]
    })

    return result
  }
}
