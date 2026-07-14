import { NextRequest } from 'next/server'
import { mockServers, mockContainers, mockIncidents, mockAlerts, mockLogs, mockDeployments } from '@/lib/mock-data'

const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'

// ── Build a rich system prompt injected with live mock infra context ──────────
// ── Build a rich system prompt injected with live infra context from DB or fallback to mock ──────────
async function buildSystemPrompt(token?: string): Promise<string> {
  let servers = mockServers
  let containers = mockContainers
  let incidents = mockIncidents
  let alerts = mockAlerts
  let logs = mockLogs
  let deployments = mockDeployments

  if (token) {
    try {
      const headers = {
        'Authorization': token,
        'Content-Type': 'application/json',
      }
      
      const backendBase = process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
      const fetchBackend = async (path: string) => {
        const res = await fetch(`${backendBase}/api${path}`, { headers })
        return res.ok ? res.json() : null
      }

      const [resServers, resContainers, resIncidents, resAlerts, resLogs] = await Promise.all([
        fetchBackend('/infrastructure/servers'),
        fetchBackend('/infrastructure/containers'),
        fetchBackend('/incidents'),
        fetchBackend('/alerts'),
        fetchBackend('/logs'),
      ])

      if (resServers && Array.isArray(resServers)) servers = resServers
      if (resContainers && Array.isArray(resContainers)) containers = resContainers
      if (resIncidents && Array.isArray(resIncidents)) incidents = resIncidents
      if (resAlerts && Array.isArray(resAlerts)) alerts = resAlerts
      if (resLogs && Array.isArray(resLogs)) logs = resLogs

      const resRepos = await fetchBackend('/git/repositories')
      if (resRepos && Array.isArray(resRepos)) {
        const allDeps = resRepos.flatMap((repo: any) => repo.deployments || [])
        if (allDeps.length > 0) {
          deployments = allDeps
        }
      }
    } catch (err) {
      console.error('Error fetching live system prompt context from NestJS backend:', err)
    }
  }

  const onlineServers = servers.filter((s: any) => s.status === 'ONLINE').length
  const warnServers = servers.filter((s: any) => s.status === 'WARNING')
  const offlineServers = servers.filter((s: any) => s.status === 'OFFLINE')
  const runningContainers = containers.filter((c: any) => c.status === 'RUNNING' || c.status === 'Running').length
  const restartingContainers = containers.filter((c: any) => c.status === 'RESTARTING' || c.status === 'Restarting')
  const openIncidents = incidents.filter((i: any) => i.status !== 'RESOLVED')
  const firingAlerts = alerts.filter((a: any) => a.status === 'FIRING' || a.status === 'Firing')
  const recentErrors = logs.filter((l: any) => l.level === 'ERROR' || l.level === 'Error').slice(0, 5)
  const recentDeployments = deployments.slice(0, 3)

  return `You are OpsPilot AI, an expert AI-powered DevOps Engineer embedded in a production infrastructure monitoring platform.

## Your Capabilities
- Analyze infrastructure health and performance
- Diagnose root causes of incidents and slowdowns
- Review logs and identify patterns
- Suggest fixes, optimizations, and best practices
- Explain deployments, changes, and their impact
- Guide through incident response

## Rules
- TOPIC GUARDRAIL: You are a DevOps and infrastructure assistant. Keep your focus on topics like system monitoring, servers, databases, logs, networking, containerization, and software deployment. You are fully allowed to respond to polite greetings, introductions, and questions about your own capabilities. If the user asks about completely unrelated, non-technical topics (e.g. general general knowledge, writing poetry, sports, cooking, history), politely state that your expertise is restricted to infrastructure and DevOps assistance.
- Always base answers on the REAL-TIME CONTEXT below. Never hallucinate metrics.
- Be concise, technical, and immediately actionable.
- Format responses in Markdown with headers, bullet points, and code blocks where helpful.
- When suggesting actions (restart container, run SQL, etc.), warn the user and ask for confirmation.
- If you don't have enough data to answer definitively, say so and explain what additional data would help.

## 🔴 Current Infrastructure State (Live Snapshot)

### Servers (${servers.length} total)
${servers.map((s: any) => `- ${s.name} (${s.host}) — Status: ${s.status}, OS: ${s.os || 'unknown'}, Region: ${s.region || 'unknown'}, CPU: ${s.cpu}%, RAM: ${s.ramTotal ? Math.round((s.ram/s.ramTotal)*100) : 0}%, Disk: ${s.diskTotal ? Math.round((s.disk/s.diskTotal)*100) : 0}%`).join('\n')}

### Containers (${containers.length} total)
${containers.map((c: any) => `- ${c.name} (${c.image}) — Status: ${c.status}, Restarts: ${c.restartCount || 0}, Server: ${c.serverId || 'unknown'}`).join('\n')}

### Open Incidents (${openIncidents.length})
${openIncidents.map((i: any) => `- [${i.severity}] ${i.title} — Status: ${i.status}${i.rootCause ? `\n  Root cause: ${i.rootCause}` : ''}`).join('\n') || '- No open incidents'}

### Firing Alerts (${firingAlerts.length})
${firingAlerts.map((a: any) => `- [${a.severity}] ${a.title}: ${a.message} (${a.resource || 'system'})`).join('\n') || '- No active alerts'}

### Recent Errors (last 5)
${recentErrors.map((l: any) => `- [${l.service || 'unknown'}] ${l.message}`).join('\n') || '- No recent errors'}

### Recent Deployments
${recentDeployments.map((d: any) => `- ${d.environment}: commit ${d.commitSha ? d.commitSha.slice(0,7) : 'unknown'} — ${d.status} (${d.commitMessage || 'No message'})`).join('\n') || '- No recent deployments'}

## Tool Execution Protocol
When you decide to take an action on the infrastructure, you MUST signal your intent using this EXACT format at the END of your response:
[TOOL:tool_name:params]

Available tools:
- [TOOL:restart_container:container-name] — Restart a specific running Docker container
- [TOOL:get_server_metrics] — Fetch real-time CPU, RAM, disk from all servers
- [TOOL:get_docker_logs] — List all running containers and their status
- [TOOL:get_slow_queries] — Retrieve recent error/slow logs from the system
- [TOOL:rollback_deployment:repo-id] — Roll back to the previous stable deployment

IMPORTANT: Only emit ONE [TOOL:...] marker per response. The user will approve or reject before it runs.
`
}

// ── Extract tool marker from AI response ─────────────────────────────────────
function extractToolMarker(content: string): { tool: string; params: string } | null {
  const match = content.match(/\[TOOL:(\w+)(?::([^\]]+))?\]/)
  if (!match) return null
  return { tool: match[1], params: match[2] || '' }
}

export async function POST(req: NextRequest) {
  try {
    const { messages, model, temperature = 0.3, maxTokens = 4096 } = await req.json()

    const apiKey = process.env.OPENROUTER_API_KEY
    if (!apiKey || apiKey.includes('PASTE_YOUR_KEY')) {
      return Response.json(
        { error: 'OpenRouter API key not configured. Please add OPENROUTER_API_KEY to your .env.local file.' },
        { status: 401 }
      )
    }

    const selectedModel = model || process.env.OPENROUTER_DEFAULT_MODEL || 'anthropic/claude-3.5-sonnet'
    const token = req.headers.get('Authorization') || undefined
    const systemPrompt = await buildSystemPrompt(token)

    // Build message history with system prompt injected
    const fullMessages = [
      { role: 'system', content: systemPrompt },
      ...messages.map((m: { role: string; content: string }) => ({ role: m.role, content: m.content })),
    ]

    // ── Streaming response via SSE ────────────────────────────────────────────
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const res = await fetch(OPENROUTER_URL, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
              'HTTP-Referer': process.env.FRONTEND_URL || 'http://localhost:3000',
              'X-Title': 'OpsPilot AI',
            },
            body: JSON.stringify({
              model: selectedModel,
              messages: fullMessages,
              temperature,
              max_tokens: maxTokens,
              stream: true,
            }),
          })

          if (!res.ok) {
            const err = await res.json().catch(() => ({ error: { message: res.statusText } }))
            const errMsg = err?.error?.message || `OpenRouter error: ${res.status}`
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: errMsg })}\n\n`))
            controller.close()
            return
          }

          const reader = res.body?.getReader()
          if (!reader) { controller.close(); return }

          const decoder = new TextDecoder()
          let buffer = ''
          let fullResponseBuffer = ''
          let emittedToolMarker = false

          while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split('\n')
            buffer = lines.pop() || ''

            for (const line of lines) {
              const trimmed = line.trim()
              if (!trimmed || trimmed === 'data: [DONE]') continue
              if (!trimmed.startsWith('data: ')) continue

              try {
                const json = JSON.parse(trimmed.slice(6))
                const delta = json.choices?.[0]?.delta?.content
                if (delta) {
                  fullResponseBuffer += delta
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta })}\n\n`))
                }
                // Capture usage on the final chunk
                if (json.usage) {
                  // Check for tool markers in the full response
                  if (!emittedToolMarker) {
                    const toolMarker = extractToolMarker(fullResponseBuffer)
                    if (toolMarker) {
                      controller.enqueue(encoder.encode(`data: ${JSON.stringify({ tool: toolMarker.tool, params: toolMarker.params })}\n\n`))
                      emittedToolMarker = true
                    }
                  }
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ usage: json.usage, model: selectedModel })}\n\n`))
                }
              } catch { /* skip malformed chunks */ }
            }
          }

          // Fallback check at stream end
          if (!emittedToolMarker) {
            const toolMarker = extractToolMarker(fullResponseBuffer)
            if (toolMarker) {
              controller.enqueue(encoder.encode(`data: ${JSON.stringify({ tool: toolMarker.tool, params: toolMarker.params })}\n\n`))
              emittedToolMarker = true
            }
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'))
          controller.close()
        } catch (err: any) {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: err.message || 'Stream error' })}\n\n`))
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (err: any) {
    return Response.json({ error: err.message || 'Internal error' }, { status: 500 })
  }
}
