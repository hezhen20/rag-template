import { env } from '../config/env.js'

interface DeepSeekDelta {
  choices?: Array<{
    delta?: {
      content?: string
    }
  }>
  usage?: {
    total_tokens?: number
  }
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

function parseSseData(buffer: string) {
  const frames = buffer.split('\n\n')
  return {
    completeFrames: frames.slice(0, -1),
    rest: frames.at(-1) ?? ''
  }
}

/**
 * Calls DeepSeek through its OpenAI-compatible chat completions endpoint.
 *
 * The rest of the backend only depends on the async generator contract: it
 * yields small text deltas as the model produces them. If the project later
 * switches to another OpenAI-compatible provider, this file is the main place
 * that should change.
 */
export async function* streamDeepSeekChat(messages: ChatMessage[]) {
  if (!env.deepseek.apiKey) {
    throw new Error('DEEPSEEK_API_KEY is not configured')
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), env.deepseek.timeoutMs)

  try {
    const response = await fetch(`${env.deepseek.baseUrl.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.deepseek.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: env.deepseek.model,
        messages,
        temperature: env.deepseek.temperature,
        max_tokens: env.deepseek.maxTokens,
        stream: true
      }),
      signal: controller.signal
    })

    if (!response.ok || !response.body) {
      const detail = await response.text().catch(() => '')
      throw new Error(`DeepSeek request failed: ${response.status} ${detail}`)
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    while (true) {
      const { value, done } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const { completeFrames, rest } = parseSseData(buffer)
      buffer = rest

      for (const frame of completeFrames) {
        const dataLines = frame
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.startsWith('data:'))
          .map((line) => line.slice('data:'.length).trim())

        for (const dataLine of dataLines) {
          if (!dataLine || dataLine === '[DONE]') continue
          const payload = JSON.parse(dataLine) as DeepSeekDelta
          const content = payload.choices?.[0]?.delta?.content
          if (content) yield content
        }
      }
    }
  } finally {
    clearTimeout(timeout)
  }
}
