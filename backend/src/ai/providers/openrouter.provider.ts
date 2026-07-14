import { Injectable } from '@nestjs/common'
import axios from 'axios'

export interface AIProviderInterface {
  chat(messages: { role: string; content: string }[], model: string, options?: { temperature?: number; maxTokens?: number }): Promise<{ content: string; inputTokens: number; outputTokens: number }>
}

@Injectable()
export class OpenRouterProvider implements AIProviderInterface {
  private readonly baseUrl = 'https://openrouter.ai/api/v1'

  async chat(messages: { role: string; content: string }[], model: string, options?: { temperature?: number; maxTokens?: number }) {
    const res = await axios.post(`${this.baseUrl}/chat/completions`, {
      model, messages,
      temperature: options?.temperature ?? 0.3,
      max_tokens: options?.maxTokens ?? 4096,
    }, {
      headers: {
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:3000',
        'X-Title': 'OpsPilot AI',
      }
    })
    const choice = res.data.choices[0]
    return { content: choice.message.content, inputTokens: res.data.usage.prompt_tokens, outputTokens: res.data.usage.completion_tokens }
  }
}
