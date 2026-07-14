import { NextRequest } from 'next/server'

// Curated model list — no need to hit the API for this
export const OPENROUTER_MODELS = [
  { id: 'poolside/laguna-xs-2.1:free', name: 'Poolside Laguna XS 2.1 (Free)', provider: 'Poolside', context: 32000, description: 'Fast code-specialized model (Free tier)', recommended: true },
  { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', provider: 'Anthropic', context: 200000, description: 'Best for complex analysis and code' },
  { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku', provider: 'Anthropic', context: 200000, description: 'Fast and cost-effective' },
  { id: 'openai/gpt-4o', name: 'GPT-4o', provider: 'OpenAI', context: 128000, description: 'Multimodal, excellent reasoning' },
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', provider: 'OpenAI', context: 128000, description: 'Cheaper GPT-4 class model' },
  { id: 'openai/gpt-4-turbo', name: 'GPT-4 Turbo', provider: 'OpenAI', context: 128000, description: 'Powerful with vision support' },
  { id: 'google/gemini-pro-1.5', name: 'Gemini 1.5 Pro', provider: 'Google', context: 1000000, description: '1M context window' },
  { id: 'google/gemini-flash-1.5', name: 'Gemini 1.5 Flash', provider: 'Google', context: 1000000, description: 'Fast and cheap with 1M context' },
  { id: 'meta-llama/llama-3.1-70b-instruct', name: 'Llama 3.1 70B', provider: 'Meta', context: 128000, description: 'Open-source powerhouse' },
  { id: 'meta-llama/llama-3.1-8b-instruct', name: 'Llama 3.1 8B', provider: 'Meta', context: 128000, description: 'Cheapest option, good for simple tasks' },
  { id: 'mistralai/mistral-large', name: 'Mistral Large', provider: 'Mistral', context: 128000, description: 'Strong European model' },
  { id: 'deepseek/deepseek-r1', name: 'DeepSeek R1', provider: 'DeepSeek', context: 64000, description: 'Excellent at reasoning and code' },
  { id: 'qwen/qwen-2.5-72b-instruct', name: 'Qwen 2.5 72B', provider: 'Alibaba', context: 128000, description: 'Strong multilingual model' },
]

export async function GET() {
  const apiKey = process.env.OPENROUTER_API_KEY
  const configured = apiKey && !apiKey.includes('PASTE_YOUR_KEY')
  const currentModel = process.env.OPENROUTER_DEFAULT_MODEL || 'anthropic/claude-3.5-sonnet'

  return Response.json({
    configured,
    currentModel,
    models: OPENROUTER_MODELS,
  })
}
