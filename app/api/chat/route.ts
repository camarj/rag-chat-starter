import { anthropic } from '@ai-sdk/anthropic'
import { streamText } from 'ai'
import { retrieveContext, buildRAGPrompt, calculateConfidence } from '@/lib/rag'

export const runtime = 'nodejs'
export const maxDuration = 30

export async function POST(req: Request) {
  try {
    const { query } = await req.json()

    if (!query || typeof query !== 'string') {
      return new Response('Query is required', { status: 400 })
    }

    // Recuperar contexto relevante
    const contexts = await retrieveContext(query, 3)

    // Calcular confianza
    const confidence = calculateConfidence(contexts)

    // Construir prompt con RAG
    const prompt = buildRAGPrompt(query, contexts)

    // Streaming con Claude Sonnet 4
    const result = streamText({
      model: anthropic('claude-sonnet-4-20250514'),
      prompt,
      temperature: 0.3,
    })

    // Agregar metadata de fuentes en los headers
    const response = result.toTextStreamResponse()

    // Agregar headers personalizados con metadata
    response.headers.set('X-Confidence', confidence.toString())

    // Codificar sources en base64 para evitar problemas con caracteres Unicode
    const sourcesJson = JSON.stringify(contexts)
    const sourcesBase64 = Buffer.from(sourcesJson, 'utf-8').toString('base64')
    response.headers.set('X-Sources', sourcesBase64)

    return response
  } catch (error) {
    console.error('Chat error:', error)
    return new Response('Internal server error', { status: 500 })
  }
}
